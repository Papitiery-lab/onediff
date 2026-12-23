import { timed } from "@/core/site/perf";
import { setAnalysisLang } from "@/i18n/analysis-lang";
import { after } from "next/server";
import { cache } from "react";
import { mergeGames } from "@/games/aoe4/aoe4world/accounts";
import { getCivGameCounts, getCivStats, getPlayer, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import type { Player } from "@/games/aoe4/aoe4world/types";
import { CIV_IDS, isListedMode } from "@/games/aoe4/aoe4world/labels";
import { masteries, sumCounts, type CivMastery } from "./mastery";
import { CIV_FAMILY, familyCounts, STYLE_WINDOW, styleHit, TIERED_STYLES, tieredStyles, type StyleGame, type TieredStyle } from "./styles";
import { currentUser } from "@/core/account/current";
import { countHits, recordHits, type BadgeHit } from "@/core/gamification/hits";
import type { HabitGame } from "./habits";
import { gameReads } from "./game-reads";
import { countIsStale, saveCivCount, storedCivCount, type CivCount } from "./civ-count-store";
import { getDb, type Db } from "@/core/db";
import { bracketOf, civMeta, statsModeOf, type MetaByMode, type MetaGame } from "./meta";

/** Waits for `p` at most `ms`, then gives null; the work goes on in the background and fills the cache. */
function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p.catch(() => null), new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);
}

/** Counting again, in the background: at most one per account at a time. */
const counting = new Map<number, Promise<CivCount | null>>();
function countAgain(id: number, db: Db | null): Promise<CivCount | null> {
  const known = counting.get(id);
  if (known) return known;
  const work = getCivGameCounts(id, CIV_IDS)
    .then(async (fresh) => {
      if (db) await saveCivCount(db, id, fresh).catch(() => undefined);
      return fresh as CivCount;
    })
    .catch(() => null)
    .finally(() => counting.delete(id));
  counting.set(id, work);
  return work;
}

/**
 * Counts of one account: the stored count by civ (database, else a fresh one from aoe4world, then stored), plus the games
 * started since it was taken. A stored count that the latest games no longer reach back to is used once more and taken
 * again in the background.
 */
async function accountCounts(id: number): Promise<Map<string, number>> {
  const db = await getDb().catch(() => null);
  const [stored, recent] = await Promise.all([
    db ? storedCivCount(db, id).catch(() => null) : null,
    getPlayerGames(id, { limit: 50 }).catch(() => ({ games: [] })),
  ]);
  let base = stored;
  if (!base) {
    base = await countAgain(id, db);
    if (!base) throw new Error("civ counts unavailable");
  } else if (countIsStale(base.asOf, recent.games.map((g) => g.started_at), 50, Date.now())) {
    void countAgain(id, db);
  }
  const counts = new Map(base.counts);
  const asOf = new Date(base.asOf).getTime();
  for (const g of mergeGames([{ account: id, games: recent.games }])) {
    if (g.me && new Date(g.game.started_at).getTime() > asOf) counts.set(g.me.civilization, (counts.get(g.me.civilization) ?? 0) + 1);
  }
  return counts;
}

/**
 * Civilization masteries of a player's own accounts. The per-civ counts are cached for days
 * (see getCivGameCounts) and topped up with the latest games. Null while a first count is still
 * running (it keeps filling the cache in the background): the page says to come back shortly.
 */
async function loadMasteriesRaw(profileIds: number[], waitMs = 4000): Promise<{ list: CivMastery[]; unplayed: string[] } | null> {
  const work = Promise.all(profileIds.map(accountCounts));
  // Keeps the serverless function alive until a slow first count is done, so it reaches the cache.
  after(work.catch(() => undefined));
  const perAccount = await within(work, waitMs);
  if (!perAccount) return null;
  const list = masteries(sumCounts(perAccount));
  const played = new Set(list.map((m) => m.civilization));
  return { list, unplayed: CIV_IDS.filter((c) => !played.has(c)) };
}

/**
 * The recent games the style badges read: civ played and opening detected from the aoe4world summary.
 * `complete` is false when a list or a summary was missing (slow or rate-limited aoe4world): the badges
 * then show, but are not saved, so a missing summary never takes a badge away.
 */
async function loadStyleGamesRaw(profileIds: number[]): Promise<{ games: StyleGame[]; complete: boolean }> {
  let complete = true;
  const lists = await Promise.all(
    profileIds.map(async (id) => ({
      account: id,
      games: (
        await getPlayerGames(id, { limit: STYLE_WINDOW }).catch(() => {
          complete = false;
          return { games: [] };
        })
      ).games,
    })),
  );
  const recent = mergeGames(lists)
    .filter((g) => g.me)
    .slice(0, STYLE_WINDOW);
  // Stored reads first; a game never read is read from its aoe4world summary (game-reads.ts).
  const { reads, complete: all } = await gameReads(recent, STYLE_WAIT_MS);
  if (!all) complete = false;
  const games = recent.map((g) => {
    const read = reads.get(g.game.game_id);
    return {
      civilization: g.me!.civilization,
      opening: (read?.opening ?? null) as StyleGame["opening"],
      setup: read ? read.setup : undefined,
      gameId: g.game.game_id,
      account: g.account,
      startedAt: g.game.started_at,
    };
  });
  return { games, complete };
}

/** Start times of the last 100 games of each account (two cached pages), for the rhythm badges. */
async function loadStartTimesRaw(profileIds: number[]): Promise<{ times: Date[]; complete: boolean }> {
  let complete = true;
  const lists = await Promise.all(
    profileIds.map(async (id) => {
      const pages = await Promise.all(
        [1, 2].map((page) =>
          getPlayerGames(id, { limit: 50, page }).catch(() => {
            complete = false;
            return { games: [] };
          }),
        ),
      );
      return { account: id, games: pages.flatMap((p) => p.games) };
    }),
  );
  return { times: mergeGames(lists).map((g) => new Date(g.game.started_at)), complete };
}

/** Rating used to pick the tier list of a queue: rank points for ranked games, Elo for quick matches. */
function ratingFor(player: Player | null, kind: string): number | undefined {
  if (!player) return undefined;
  if (kind === "rm_1v1") return player.modes.rm_solo?.rating;
  if (kind.startsWith("rm_")) return player.modes.rm_team?.rating;
  return player.modes[kind]?.rating;
}

/**
 * Recent games and tier lists for the meta badges. Each game's mode is keyed with the Elo bracket of
 * the player in that queue ("rm_2v2@1000-1199"), so every game is read against the tier list of the
 * player's own level. One cached stats request per queue and bracket (only queues with 3 games or more).
 */
async function loadMetaGamesRaw(profileIds: number[]): Promise<{ games: MetaGame[]; meta: MetaByMode; complete: boolean }> {
  let complete = true;
  const [lists, players] = await Promise.all([
    Promise.all(
      profileIds.map(async (id) => {
        const pages = await Promise.all(
          [1, 2].map((page) =>
            getPlayerGames(id, { limit: 50, page }).catch(() => {
              complete = false;
              return { games: [] };
            }),
          ),
        );
        return { account: id, games: pages.flatMap((p) => p.games) };
      }),
    ),
    Promise.all(profileIds.map((id) => getPlayer(id).catch(() => null))),
  ]);
  if (players.some((p) => p === null)) complete = false;
  const byId = new Map(profileIds.map((id, i) => [id, players[i]]));

  const games: MetaGame[] = [];
  for (const g of mergeGames(lists)) {
    if (!g.me || !isListedMode(g.game.kind)) continue;
    const mode = statsModeOf(g.game.kind);
    const bracket = bracketOf(mode, ratingFor(byId.get(g.account) ?? null, g.game.kind));
    const myTeam = g.game.teams.find((t) => t.some((p) => p.player.profile_id === g.account));
    const enemies = g.game.teams.filter((t) => t !== myTeam).flat().map((p) => p.player.civilization);
    games.push({ mode: `${mode}@${bracket ?? ""}`, civ: g.me.civilization, won: g.me.result === null ? null : g.me.result === "win", enemies });
  }

  const counts = new Map<string, number>();
  for (const g of games) counts.set(g.mode, (counts.get(g.mode) ?? 0) + 1);
  const keys = [...counts].filter(([, n]) => n >= 3).map(([k]) => k);
  const meta: MetaByMode = new Map();
  for (const key of keys) {
    const [mode, rating] = key.split("@");
    const stats = await getCivStats(mode, rating ? { rating } : {}).catch(() => null);
    if (stats) meta.set(key, civMeta(stats.data));
    else complete = false;
  }
  return { games, meta, complete };
}

/**
 * Tiered style badges (Martin, 05/12). Openings: every analysed game in the style is kept in the 1DIFF
 * account (badge_hits), so the count grows visit after visit; without an account, only the last games
 * count. Civ families: every game of those civs, from the cached aoe4world counts of the masteries.
 * `complete` is false while the civ counts are still loading: the tiers then show, but are not saved.
 */
async function loadStyleProgressRaw(
  profileIds: number[],
  own: boolean,
  lang?: string,
): Promise<{ recent: StyleGame[]; styles: TieredStyle[]; complete: boolean }> {
  const [style, mastered, me] = await Promise.all([
    loadStyleGames(profileIds),
    loadMasteries(profileIds),
    own ? currentUser() : Promise.resolve(null),
  ]);
  const openings = TIERED_STYLES.filter((k) => !CIV_FAMILY[k]);
  const hits: BadgeHit[] = style.games.flatMap((g) =>
    g.gameId && g.account && g.startedAt
      ? openings.filter((k) => styleHit(k, g)).map((badge) => ({ badge, gameId: g.gameId!, profileId: g.account!, playedAt: g.startedAt! }))
      : [],
  );
  let counts = new Map<string, number>();
  if (me) {
    await recordHits(me.db, me.user.id, "aoe4", hits).catch(() => undefined);
    counts = await countHits(me.db, me.user.id, "aoe4", profileIds).catch(() => counts);
  }
  // Never below what the last games show (no account, or a database hiccup).
  for (const h of hits) counts.set(h.badge, Math.max(counts.get(h.badge) ?? 0, hits.filter((x) => x.badge === h.badge).length));

  const civ = mastered ? new Map(mastered.list.map((m) => [m.civilization, m.count])) : null;
  const families = civ
    ? familyCounts(civ)
    : familyCounts(style.games.reduce((m, g) => m.set(g.civilization, (m.get(g.civilization) ?? 0) + 1), new Map<string, number>()));
  for (const [k, n] of families) counts.set(k, n);
  setAnalysisLang(lang);
  return { recent: style.games, styles: tieredStyles(counts, style.games), complete: style.complete && civ !== null };
}

/** A style game not stored yet is waited for this long, all games together. */
const STYLE_WAIT_MS = 2500;

/** At most this many games of the season are read (two pages of the games list). */
export const HABIT_GAMES = 100;
/** A summary not cached yet is waited for this long only; its read goes on and fills the cache for the next visit. */
const HABIT_SUMMARY_WAIT_MS = 1500;

/**
 * The habit measures of the current season's games (Martin, 14/12: "sur la saison complète", not the last 10),
 * newest first, from the aoe4world summaries (cached for days). The season is the latest ranked season in the
 * list; quick matches (season 0) played since its first game count too. `complete` is false when a list or a
 * summary was missing: the habits then show but are not saved. Games without a summary are left out.
 * Wrapped in cache(): the badges, their saving and the habit cards read it in the same request.
 */
const loadHabitGamesRaw = async (profileIds: number[]): Promise<{ games: HabitGame[]; complete: boolean; season: number | null }> => {
  let complete = true;
  const lists = await Promise.all(
    profileIds.map(async (id) => {
      const pages = await Promise.all(
        [1, 2].map((page) =>
          getPlayerGames(id, { limit: 50, page }).catch(() => {
            complete = false;
            return { games: [] };
          }),
        ),
      );
      return { account: id, games: pages.flatMap((p) => p.games) };
    }),
  );
  const all = mergeGames(lists).filter((g) => g.me && g.game.kind !== undefined && isListedMode(g.game.kind));
  const season = Math.max(0, ...all.map((g) => g.game.season ?? 0)) || null;
  const firstOfSeason = season ? Math.min(...all.filter((g) => g.game.season === season).map((g) => new Date(g.game.started_at).getTime())) : 0;
  const recent = all.filter((g) => new Date(g.game.started_at).getTime() >= firstOfSeason).slice(0, HABIT_GAMES);
  // Stored reads first (one query for the season); a game never read is read from its aoe4world summary, and one not
  // ready in time is left out of this visit and stored for the next (game-reads.ts).
  const { reads, complete: allRead } = await gameReads(recent, HABIT_SUMMARY_WAIT_MS);
  if (!allRead) complete = false;
  const read = recent.map((g) => reads.get(g.game.game_id)?.habit ?? null);
  return { games: read.filter((x): x is HabitGame => x !== null), complete, season };
};

// ---------- Timed entry points ----------
// Each block of "Ma progression" reads through one of these: a slow one leaves a line in the server's log (core/site/perf).
const done = (r: { complete: boolean } | null) => (r === null ? "pending" : r.complete ? "complete" : "partial");
const n = (ids: number[]) => `accounts=${ids.length}`;

export const loadMasteries = (profileIds: number[], waitMs = 4000) => timed("progress.masteries", () => loadMasteriesRaw(profileIds, waitMs), (r) => `${n(profileIds)} ${r ? "ready" : "pending"}`);
export const loadStyleGames = (profileIds: number[]) => timed("progress.styleGames", () => loadStyleGamesRaw(profileIds), (r) => `${n(profileIds)} games=${r.games.length} ${done(r)}`);
export const loadStartTimes = (profileIds: number[]) => timed("progress.startTimes", () => loadStartTimesRaw(profileIds), (r) => `${n(profileIds)} ${done(r)}`);
export const loadMetaGames = (profileIds: number[]) => timed("progress.metaGames", () => loadMetaGamesRaw(profileIds), (r) => `${n(profileIds)} games=${r.games.length} ${done(r)}`);
export const loadStyleProgress = (profileIds: number[], own: boolean, lang?: string) => timed("progress.styleProgress", () => loadStyleProgressRaw(profileIds, own, lang), (r) => `${n(profileIds)} ${done(r)}`);
/** Wrapped in cache(): the badges, their saving and the habit cards read it in the same request. */
export const loadHabitGames = cache((profileIds: number[]) => timed("progress.habitGames", () => loadHabitGamesRaw(profileIds), (r) => `${n(profileIds)} games=${r.games.length} ${done(r)}`));
