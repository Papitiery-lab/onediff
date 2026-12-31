import { cacheLife } from "next/cache";
import { FRESH_MISSING_LIFE, startedRecently } from "./fresh-games";
import { gamesLeaderboard } from "./labels";
import { AOE4WORLD_HEADERS } from "./user-agent";
import { parseSeasonPeaks, type SeasonPeaks } from "./season-peaks";
import type { AgeupKind, AgeupStats, CivAgeups, CivMatchup, RankGroup, TimingBucket } from "../analysis/age-benchmark";
import { limitRequests, RequestLimitReached } from "./request-limit";
import { SummaryBusy, throughSummaryGate, tripSummaryBreaker } from "./summary-gate";
import { PLUS_RATINGS, type PlusLevel } from "./stats";
import type {
  CivStats,
  Game,
  GameSummary,
  GamesPage,
  LastGame,
  LeaderboardPage,
  MapCivStats,
  MapStats,
  Player,
  PlayerSearchResult,
} from "./types";

const BASE = "https://aoe4world.com";


export class Aoe4WorldError extends Error {
  constructor(
    public status: number,
    url: string,
  ) {
    super(`aoe4world ${status} on ${url}`);
  }
}

/** Default wait for aoe4world. Without one, a stalled answer held the whole page on its loading line. */
const TIMEOUT_MS = 8000;
/** Game summaries are the slowest calls (often 5 to 10 s): the game page itself waits longer for one. */
const SUMMARY_TIMEOUT_MS = 15000;

async function getJson<T>(path: string, timeoutMs = TIMEOUT_MS): Promise<T> {
  const url = `${BASE}${path}`;
  let res: Response;
  try {
    res = await limitRequests(() =>
      fetch(url, {
        headers: AOE4WORLD_HEADERS,
        signal: AbortSignal.timeout(timeoutMs),
      }),
    );
  } catch (e) {
    if (e instanceof RequestLimitReached) throw new Aoe4WorldError(503, url);
    if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) throw new Aoe4WorldError(504, url);
    throw e;
  }
  if (!res.ok) throw new Aoe4WorldError(res.status, url);
  return (await res.json()) as T;
}

export async function searchPlayers(query: string): Promise<PlayerSearchResult> {
  "use cache";
  cacheLife("minutes");
  return getJson(`/api/v0/players/search?query=${encodeURIComponent(query)}`);
}

export async function getPlayer(profileId: number): Promise<Player> {
  "use cache";
  cacheLife("minutes");
  return getJson(`/api/v0/players/${profileId}`);
}

/**
 * Highest rating of each past season (aoe4world player page, not in the API). Cached for hours, one request
 * per player; empty on any failure, so the page falls back to the final rating of the season.
 */
export async function getSeasonPeaks(profileId: number): Promise<SeasonPeaks> {
  "use cache: remote";
  cacheLife("hours");
  try {
    const res = await limitRequests(() =>
      fetch(`${BASE}/players/${profileId}`, { headers: { ...AOE4WORLD_HEADERS, Accept: "text/html" }, signal: AbortSignal.timeout(5000) }),
    );
    if (!res.ok) return {};
    return parseSeasonPeaks(await res.text());
  } catch {
    return {};
  }
}

/** The aoe4world profile of a Steam account (SteamID64), or null when it has none. */
export async function getPlayerBySteamId(steamId: string): Promise<Player | null> {
  "use cache";
  cacheLife("hours");
  if (!/^\d{17}$/.test(steamId)) return null;
  try {
    return await getJson<Player>(`/api/v0/players/${steamId}`);
  } catch (e) {
    if ((e as Partial<Aoe4WorldError>).status === 404) return null;
    throw e;
  }
}

/**
 * The player's game in progress, or the last one (aoe4world sees a game as soon as it starts).
 * Cached 10 s: a page that refreshes every 15 s costs aoe4world at most one request per player every 10 s,
 * however many people watch it, like the aoe4world overlay does.
 */
export async function getLastGame(profileId: number): Promise<LastGame | null> {
  "use cache";
  cacheLife({ stale: 10, revalidate: 10, expire: 60 });
  try {
    return await getJson<LastGame>(`/api/v0/players/${profileId}/games/last`);
  } catch (e) {
    if ((e as Partial<Aoe4WorldError>).status === 404) return null;
    throw e;
  }
}

/** The first page of 50, unfiltered: the request every shorter first page is cut from. */
const FIRST_PAGE = 50;
const gamesInFlight = new Map<string, Promise<GamesPage>>();

/**
 * A page of a player's games. A first page of fewer than 50 games, unfiltered, is cut from the first page of 50: the
 * blocks of a page ask for 3, 6, 10, 20 and 50 games of the same player, and each was its own request to aoe4world.
 * Identical requests made at the same instant share one call (the cache only fills once the first has answered).
 */
export async function getPlayerGames(
  profileId: number,
  {
    limit = 20,
    page = 1,
    leaderboard,
    withPlayer,
  }: { limit?: number; page?: number; leaderboard?: string; /** Only games where this player also played, on either side. */ withPlayer?: number } = {},
): Promise<GamesPage> {
  const lb = gamesLeaderboard(leaderboard) ?? "";
  const cut = page === 1 && limit < FIRST_PAGE && !lb && !withPlayer;
  const asked = cut ? FIRST_PAGE : limit;
  const key = `${profileId}:${asked}:${page}:${lb}:${withPlayer ?? ""}`;
  let call = gamesInFlight.get(key);
  if (!call) {
    call = gamesPage(profileId, asked, page, lb, withPlayer ?? 0).finally(() => gamesInFlight.delete(key));
    gamesInFlight.set(key, call);
  }
  const got = await call;
  return cut ? { ...got, games: got.games.slice(0, limit), per_page: limit } : got;
}

async function gamesPage(profileId: number, limit: number, page: number, lb: string, withPlayer: number): Promise<GamesPage> {
  "use cache";
  cacheLife("minutes");
  const q = new URLSearchParams({ limit: String(limit), page: String(page) });
  if (lb) q.set("leaderboard", lb);
  if (withPlayer) q.set("opponent_profile_id", String(withPlayer));
  return getJson(`/api/v0/players/${profileId}/games?${q}`);
}

/** Every game of a player since a date (all modes), newest first, up to maxPages of 50. Kept a few minutes. */
export async function getPlayerGamesSince(profileId: number, since: string, maxPages = 6): Promise<Game[]> {
  const out: Game[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const games = (await getGamesSincePage(profileId, since, page)).games;
    out.push(...games);
    if (games.length < 50) break;
  }
  return out;
}

async function getGamesSincePage(profileId: number, since: string, page: number): Promise<GamesPage> {
  "use cache";
  cacheLife("minutes");
  const q = new URLSearchParams({ limit: "50", page: String(page), since });
  return getJson(`/api/v0/players/${profileId}/games?${q}`);
}

/** One page of 50 games, kept for hours: reading a whole history is many requests, so each is cached long. */
async function getGamesPageLong(profileId: number, page: number, leaderboard?: string): Promise<GamesPage> {
  "use cache";
  cacheLife("hours");
  const q = new URLSearchParams({ limit: "50", page: String(page) });
  const lb = gamesLeaderboard(leaderboard);
  if (lb) q.set("leaderboard", lb);
  return getJson(`/api/v0/players/${profileId}/games?${q}`);
}

/** Every game of a player in one ladder, all seasons (up to maxPages of 50), three requests at a time. */
export async function getAllPlayerGames(profileId: number, leaderboard?: string, maxPages = 24): Promise<Game[]> {
  const first = await getGamesPageLong(profileId, 1, leaderboard).catch(() => ({ games: [] as Game[], total_count: 0 }));
  const pages = Math.min(maxPages, Math.ceil((first.total_count ?? first.games.length) / 50));
  const games = [...first.games];
  for (let from = 2; from <= pages; from += 3) {
    const batch = await Promise.all(
      [from, from + 1, from + 2].filter((n) => n <= pages).map((n) => getGamesPageLong(profileId, n, leaderboard).catch(() => ({ games: [] as Game[] }))),
    );
    for (const b of batch) games.push(...b.games);
  }
  return games;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * How many games a player has played with each civilization, all modes and seasons, with the time of the count.
 * One tiny request per civ (limit=1, read total_count), two at a time with a pause, retried once:
 * aoe4world asked for few requests. Cached for days; the caller adds the games played since `asOf`.
 * Throws when a civ still fails, so a partial count is never cached.
 */
export async function getCivGameCounts(profileId: number, civilizations: string[]): Promise<{ asOf: string; counts: [string, number][] }> {
  "use cache";
  cacheLife("days");
  const asOf = new Date().toISOString();
  const one = async (civilization: string): Promise<number> => {
    const q = new URLSearchParams({ limit: "1", civilization });
    const read = () => getJson<{ total_count?: number }>(`/api/v0/players/${profileId}/games?${q}`);
    const page = await read().catch(async () => {
      await pause(1500);
      return read();
    });
    return page.total_count ?? 0;
  };
  const counts: [string, number][] = [];
  for (let i = 0; i < civilizations.length; i += 2) {
    const pair = civilizations.slice(i, i + 2);
    counts.push(...(await Promise.all(pair.map(async (c) => [c, await one(c)] as [string, number]))));
    await pause(250);
  }
  return { asOf, counts };
}

export async function getLeaderboard(
  leaderboard: string,
  { page = 1, query, country }: { page?: number; query?: string; country?: string } = {},
): Promise<LeaderboardPage> {
  "use cache";
  cacheLife("minutes");
  const q = new URLSearchParams({ page: String(page) });
  if (query) q.set("query", query);
  if (country) q.set("country", country);
  return getJson(`/api/v0/leaderboards/${leaderboard}?${q}`);
}

/** Filters accepted by the stats endpoints (see stats.ts for allowed values). */
export type StatsFilter = { rating?: string; rank_level?: string };

const statsQuery = (f: StatsFilter) => {
  const q = new URLSearchParams();
  if (f.rating) q.set("rating", f.rating);
  if (f.rank_level) q.set("rank_level", f.rank_level);
  const s = q.toString();
  return s ? `?${s}` : "";
};

// Aggregated stats move slowly: cache them for hours to keep the load on aoe4world low.
export async function getCivStats(leaderboard: string, f: StatsFilter = {}): Promise<CivStats> {
  "use cache: remote";
  cacheLife("hours");
  return getJson(`/api/v0/stats/${leaderboard}/civilizations${statsQuery(f)}`);
}

export async function getMapStats(leaderboard: string, f: StatsFilter = {}): Promise<MapStats> {
  "use cache: remote";
  cacheLife("hours");
  return getJson(`/api/v0/stats/${leaderboard}/maps${statsQuery(f)}`);
}

export async function getMapCivStats(leaderboard: string, mapId: number, f: StatsFilter = {}): Promise<MapCivStats> {
  "use cache: remote";
  cacheLife("hours");
  return getJson(`/api/v0/stats/${leaderboard}/maps/${mapId}${statsQuery(f)}`);
}

export async function getGame(profileId: number, gameId: number): Promise<Game> {
  "use cache";
  cacheLife("days");
  return getJson(`/api/v0/players/${profileId}/games/${gameId}`);
}

/**
 * Detailed game summary (age-ups, build order, resources every 20 s, kills, APM).
 *
 * This is the route the aoe4world website uses for its own game pages, not part of
 * the documented API. aoe4world agreed on Discord (Dec 2026) to its use on this public
 * site. Keep the volume low: a finished game never changes, so it is cached for days,
 * and pages fetch only the summaries they show.
 */
export async function getGameSummary(profileId: number, gameId: number): Promise<GameSummary> {
  const result = await summaryResult(profileId, gameId);
  if (result === "missing") throw new Aoe4WorldError(404, `${BASE}${summaryPath(profileId, gameId)}`);
  if (result === "busy") throw new Aoe4WorldError(503, `${BASE}${summaryPath(profileId, gameId)}`);
  return result;
}

const summaryPath = (profileId: number, gameId: number) => `/players/${profileId}/games/${gameId}/summary?camelize=true`;

/**
 * The summary, or null when aoe4world has none (404, closed match history, or a 200 with
 * {"error":"No valid summaries found"}). The "none" answer is cached too, for hours rather than
 * days (a game just played may get its summary a bit later): an error is never cached, so without
 * this every visit asked aoe4world again for the same missing summaries (139 times in 10 minutes).
 */
export async function summaryOrMissing(profileId: number, gameId: number): Promise<GameSummary | null> {
  const result = await summaryResult(profileId, gameId);
  return typeof result === "string" ? null : result;
}

/** The summary, or why there is none: "missing" (aoe4world has none) or "busy" (try again later). */
export async function summaryState(profileId: number, gameId: number): Promise<GameSummary | "missing" | "busy"> {
  return summaryResult(profileId, gameId);
}

/**
 * Cached answer: the summary, "missing" (aoe4world has none; cached for hours) or "busy"
 * (aoe4world failed or the request was held back; cached only a few minutes, so a bad moment
 * is not asked again by every visit but does not stick). Requests go through the summary gate.
 */
async function summaryResult(profileId: number, gameId: number): Promise<GameSummary | "missing" | "busy"> {
  "use cache";
  let summary: GameSummary | { error?: string };
  try {
    summary = await throughSummaryGate(() =>
      getJson<GameSummary | { error?: string }>(summaryPath(profileId, gameId), SUMMARY_TIMEOUT_MS),
    );
  } catch (e) {
    if (e instanceof SummaryBusy) {
      cacheLife({ stale: 5, revalidate: 5, expire: 30 });
      return "busy";
    }
    const status = (e as Partial<Aoe4WorldError>).status;
    if (status === 404) {
      if (startedRecently(gameId, Date.now())) cacheLife(FRESH_MISSING_LIFE);
      else cacheLife("hours");
      return "missing";
    }
    if (status === 429 || (status !== undefined && status >= 500)) {
      tripSummaryBreaker();
      cacheLife({ stale: 60, revalidate: 60, expire: 300 });
      return "busy";
    }
    throw e;
  }
  if (!summary || !Array.isArray((summary as GameSummary).players)) {
    if (startedRecently(gameId, Date.now())) cacheLife(FRESH_MISSING_LIFE);
    else cacheLife("hours");
    return "missing";
  }
  cacheLife("days");
  return summary as GameSummary;
}

/**
 * A game's summary, from any player of the game. aoe4world serves a summary only through a player
 * whose match history is public, and answers 404 through a player whose history is closed (aoe4world
 * on Discord, Dec 2026). Tries the asked player first, then the others one at a time, and stops at
 * the first answer: at most one request per player, only when the first one fails.
 * Throws the first player's error when no player can give it.
 */
export async function getGameSummaryFromAnyPlayer(profileId: number, gameId: number): Promise<GameSummary> {
  try {
    return await getGameSummary(profileId, gameId);
  } catch (first) {
    if ((first as Partial<Aoe4WorldError>).status !== 404) throw first;
    const game = await getGame(profileId, gameId).catch(() => null);
    for (const other of game ? gamePlayerIds(game).filter((p) => p !== profileId) : []) {
      try {
        return await getGameSummary(other, gameId);
      } catch (e) {
        if ((e as Partial<Aoe4WorldError>).status !== 404) throw e;
      }
    }
    throw first;
  }
}

/** Profile ids of a game's players. This endpoint lists players directly in each team (the games list wraps them in { player }). */
export function gamePlayerIds(game: Game): number[] {
  return game.teams.flat().map((t) => ("player" in t ? t.player : (t as unknown as { profile_id: number })).profile_id);
}

/**
 * A game's summary for a list row (units, title, opening), or null after `waitMs`.
 * The fetch keeps running in the background and fills the cache, so the next visit shows it:
 * a slow or rate-limited aoe4world no longer holds a whole page on its loading line.
 */
export function summaryOrNull(profileId: number, gameId: number, waitMs = 3500): Promise<GameSummary | null> {
  return Promise.race([
    getGameSummary(profileId, gameId).catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), waitMs)),
  ]);
}


export type MatchupStat = { civilization: string; other_civilization: string; win_rate: number; games_count: number };

/** Win rate of each civilization against each other one (1v1 ranked only), cached for hours. */
export async function getMatchupStats(leaderboard = "rm_solo"): Promise<{ patch: string; data: MatchupStat[] }> {
  "use cache: remote";
  cacheLife("hours");
  const j = await getJson<{ patch: string; data: MatchupStat[] }>(`/api/v0/stats/${leaderboard}/matchups`);
  return {
    patch: j.patch,
    data: j.data.map((m) => ({ civilization: m.civilization, other_civilization: m.other_civilization, win_rate: m.win_rate, games_count: m.games_count })),
  };
}

type AgeupRow = {
  civilization: string;
  player_games_count: number;
  win_rate: number | null;
  age2_pbgid: number | null;
  age2_finished_at_average: number | null;
  age3_finished_at_average: number | null;
  age4_finished_at_average: number | null;
};

const ageupRow = (r: AgeupRow): CivAgeups => ({
  civ: r.civilization,
  games: r.player_games_count,
  winRate: r.win_rate ?? null,
  feudal: r.age2_finished_at_average,
  castle: r.age3_finished_at_average,
  imperial: r.age4_finished_at_average,
  landmark: r.age2_pbgid,
});

/** A rank group, or a rating range ("> 700", for the "and above" filters), or everyone (null). */
type AgeupLevel = RankGroup | { rating: string } | null;
const ageupQuery = (kind: AgeupKind, rank: AgeupLevel, civ?: string) =>
  `kind=${kind}${typeof rank === "string" ? `&rank_level=${rank}` : rank ? `&rating=${encodeURIComponent(rank.rating)}` : ""}${civ ? `&civilization=${encodeURIComponent(civ)}` : ""}`;

/**
 * Average age-up times of each civilization, and of each Feudal landmark, in one ranked mode on the
 * current patches, for one rank group (all ranks when null). Undocumented route of aoe4world's age-up
 * page, open to us "within reason" (aoe4world on Discord, Dec 2026): one request per mode and rank
 * group, cached for a day. Only the rows we use are kept (the answer weighs about 600 KB).
 */
export async function getAgeupStats(rank: AgeupLevel, kind: AgeupKind = "rm_solo"): Promise<AgeupStats> {
  "use cache: remote";
  cacheLife("days");
  const j = await getJson<{
    data: { age1: AgeupRow[]; "age1-2": AgeupRow[] };
    ageups_metadata?: { pbgid: number; name: string; civs: string[]; new_age: number }[];
  }>(`/api/v0/stats/analytics/ageups?${ageupQuery(kind, rank)}`);
  return {
    civs: j.data.age1.filter((r) => r.civilization).map(ageupRow),
    byLandmark: (j.data["age1-2"] ?? []).filter((r) => r.civilization && r.age2_pbgid).map(ageupRow),
    landmarks: (j.ageups_metadata ?? []).map((m) => ({ pbgid: m.pbgid, name: m.name, civs: m.civs, newAge: m.new_age })),
  };
}

/** Wins and losses by age-up time (5 s steps) for one civilization, mode and rank group. Cached for a day. */
export async function getAgeupDistribution(civ: string, rank: AgeupLevel, kind: AgeupKind = "rm_solo"): Promise<TimingBucket[]> {
  "use cache: remote";
  cacheLife("days");
  const j = await getJson<{ data: { grouping_label: string; time_group: number; win_count: number; loss_count: number }[] }>(
    `/api/v0/stats/analytics/ageups/distribution?${ageupQuery(kind, rank, civ)}`,
  );
  return j.data
    .filter((r) => r.grouping_label === "age2" || r.grouping_label === "age3" || r.grouping_label === "age4")
    .map((r) => ({ age: r.grouping_label as TimingBucket["age"], at: r.time_group, wins: r.win_count, losses: r.loss_count }));
}

/** Win rate of one civilization against each other one, for one mode and rank group. Cached for a day. */
export async function getAgeupMatchups(civ: string, rank: AgeupLevel, kind: AgeupKind = "rm_solo"): Promise<CivMatchup[]> {
  "use cache: remote";
  cacheLife("days");
  const j = await getJson<{ data: { opponent_civilization: string; player_games_count: number; win_rate: number }[] }>(
    `/api/v0/stats/analytics/ageups/matchups?${ageupQuery(kind, rank, civ)}`,
  );
  return j.data.map((r) => ({ opponent: r.opponent_civilization, games: r.player_games_count, winRate: r.win_rate }));
}

const ratingLevels = (level: PlusLevel): AgeupLevel[] => PLUS_RATINGS[level].map((r) => (r ? { rating: r } : null));
const weigh = (rows: CivAgeups[], key: (r: CivAgeups) => string): CivAgeups[] => {
  const by = new Map<string, CivAgeups[]>();
  for (const r of rows) by.set(key(r), [...(by.get(key(r)) ?? []), r]);
  const avg = (rs: CivAgeups[], f: (r: CivAgeups) => number | null) => {
    const ok = rs.filter((r) => f(r) != null && r.games > 0);
    const n = ok.reduce((s, r) => s + r.games, 0);
    return n ? ok.reduce((s, r) => s + f(r)! * r.games, 0) / n : null;
  };
  return [...by.values()].map((rs) => ({ ...rs[0], games: rs.reduce((s, r) => s + r.games, 0), winRate: avg(rs, (r) => r.winRate), feudal: avg(rs, (r) => r.feudal), castle: avg(rs, (r) => r.castle), imperial: avg(rs, (r) => r.imperial) }));
};

/** Age-up times for "this league and above" (Martin, 14/12): one request, or two added up by games. */
export async function getAgeupStatsPlus(level: PlusLevel, kind: AgeupKind = "rm_solo"): Promise<AgeupStats> {
  const parts = await Promise.all(ratingLevels(level).map((l) => getAgeupStats(l, kind)));
  if (parts.length === 1) return parts[0];
  return {
    civs: weigh(parts.flatMap((p) => p.civs), (r) => r.civ),
    byLandmark: weigh(parts.flatMap((p) => p.byLandmark), (r) => `${r.civ}|${r.landmark ?? ""}`),
    landmarks: parts[0].landmarks,
  };
}
export async function getAgeupDistributionPlus(civ: string, level: PlusLevel, kind: AgeupKind = "rm_solo"): Promise<TimingBucket[]> {
  return (await Promise.all(ratingLevels(level).map((l) => getAgeupDistribution(civ, l, kind)))).flat();
}
export async function getAgeupMatchupsPlus(civ: string, level: PlusLevel, kind: AgeupKind = "rm_solo"): Promise<CivMatchup[]> {
  const rows = (await Promise.all(ratingLevels(level).map((l) => getAgeupMatchups(civ, l, kind)))).flat();
  const by = new Map<string, CivMatchup>();
  for (const r of rows) {
    const o = by.get(r.opponent);
    if (!o) by.set(r.opponent, { ...r });
    else {
      const n = o.games + r.games;
      o.winRate = n ? (o.winRate * o.games + r.winRate * r.games) / n : o.winRate;
      o.games = n;
    }
  }
  return [...by.values()];
}
