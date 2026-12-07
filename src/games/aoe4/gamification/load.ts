import { setAnalysisLang } from "@/i18n/analysis-lang";
import { after } from "next/server";
import { mergeGames } from "@/games/aoe4/aoe4world/accounts";
import { getCivGameCounts, getCivStats, getPlayer, summaryOrNull, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import type { Player } from "@/games/aoe4/aoe4world/types";
import { MIN_CONFIDENCE } from "@/games/aoe4/analysis/game-digest";
import { detectOpening } from "@/games/aoe4/analysis/insights";
import { CIV_IDS, isListedMode } from "@/games/aoe4/aoe4world/labels";
import { masteries, sumCounts, type CivMastery } from "./mastery";
import { CIV_FAMILY, familyCounts, STYLE_WINDOW, styleHit, TIERED_STYLES, tieredStyles, type StyleGame, type TieredStyle } from "./styles";
import { currentUser } from "@/core/account/current";
import { countHits, recordHits, type BadgeHit } from "@/core/gamification/hits";
import { habitGame, type HabitGame } from "./habits";
import { bracketOf, civMeta, statsModeOf, type MetaByMode, type MetaGame } from "./meta";

/** Runs `fn` over `items` a few at a time, to stay gentle with aoe4world. */
async function inBatches<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  return out;
}

/** Waits for `p` at most `ms`, then gives null; the work goes on in the background and fills the cache. */
function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p.catch(() => null), new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);
}

/** Counts of one account: the cached count by civ, plus the games started since it was taken. */
async function accountCounts(id: number): Promise<Map<string, number>> {
  const [base, recent] = await Promise.all([
    getCivGameCounts(id, CIV_IDS),
    getPlayerGames(id, { limit: 50 }).catch(() => ({ games: [] })),
  ]);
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
export async function loadMasteries(profileIds: number[], waitMs = 4000): Promise<{ list: CivMastery[]; unplayed: string[] } | null> {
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
export async function loadStyleGames(profileIds: number[]): Promise<{ games: StyleGame[]; complete: boolean }> {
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
  const games = await inBatches(recent, 4, async (g) => {
    const summary = await summaryOrNull(g.account, g.game.game_id);
    if (!summary) complete = false;
    const player = summary?.players.find((p) => Number(p.profileId) === g.account);
    const opening = player ? detectOpening(player) : null;
    return {
      civilization: g.me!.civilization,
      opening: opening && opening.confidence >= MIN_CONFIDENCE ? opening.key : null,
      gameId: g.game.game_id,
      account: g.account,
      startedAt: g.game.started_at,
    };
  });
  return { games, complete };
}

/** Start times of the last 100 games of each account (two cached pages), for the rhythm badges. */
export async function loadStartTimes(profileIds: number[]): Promise<{ times: Date[]; complete: boolean }> {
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
export async function loadMetaGames(profileIds: number[]): Promise<{ games: MetaGame[]; meta: MetaByMode; complete: boolean }> {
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
export async function loadStyleProgress(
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

/** How many recent games the habits read: two windows of HABIT_WINDOW, to compare the last games with the ones before. */
export const HABIT_GAMES = 24;

/**
 * The habit measures of the last games (production gaps, villagers lost…), newest first, from the aoe4world
 * summaries (cached for days). `complete` is false when a list or a summary was missing: the habits then show
 * but are not saved. Games without a summary (not analysed by aoe4world) are left out.
 */
export async function loadHabitGames(profileIds: number[]): Promise<{ games: HabitGame[]; complete: boolean }> {
  let complete = true;
  const lists = await Promise.all(
    profileIds.map(async (id) => ({
      account: id,
      games: (
        await getPlayerGames(id, { limit: HABIT_GAMES }).catch(() => {
          complete = false;
          return { games: [] };
        })
      ).games,
    })),
  );
  const recent = mergeGames(lists)
    .filter((g) => g.me && g.game.kind !== undefined && isListedMode(g.game.kind))
    .slice(0, HABIT_GAMES);
  const read = await inBatches(recent, 4, async (g) => {
    const summary = await summaryOrNull(g.account, g.game.game_id);
    if (!summary) {
      complete = false;
      return null;
    }
    try {
      return habitGame(summary, g.account, { gameId: g.game.game_id, account: g.account, at: g.game.started_at });
    } catch {
      return null;
    }
  });
  return { games: read.filter((x): x is HabitGame => x !== null), complete };
}
