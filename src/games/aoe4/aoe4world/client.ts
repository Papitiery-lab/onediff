import { cacheLife } from "next/cache";
import { gamesLeaderboard } from "./labels";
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

// aoe4world asks clients to name themselves and give a contact in the User-Agent.
const USER_AGENT =
  process.env.AOE4WORLD_USER_AGENT ?? "ReplayLab/0.1 (+https://github.com/Papitiery-lab/replay-lab)";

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
    res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) throw new Aoe4WorldError(504, url);
    throw e;
  }
  if (!res.ok) throw new Aoe4WorldError(res.status, url);
  return (await res.json()) as T;
}

export async function searchPlayers(query: string): Promise<PlayerSearchResult> {
  "use cache: remote";
  cacheLife("minutes");
  return getJson(`/api/v0/players/search?query=${encodeURIComponent(query)}`);
}

export async function getPlayer(profileId: number): Promise<Player> {
  "use cache: remote";
  cacheLife("minutes");
  return getJson(`/api/v0/players/${profileId}`);
}

/** The aoe4world profile of a Steam account (SteamID64), or null when it has none. */
export async function getPlayerBySteamId(steamId: string): Promise<Player | null> {
  "use cache: remote";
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

export async function getPlayerGames(
  profileId: number,
  {
    limit = 20,
    page = 1,
    leaderboard,
    withPlayer,
  }: { limit?: number; page?: number; leaderboard?: string; /** Only games where this player also played, on either side. */ withPlayer?: number } = {},
): Promise<GamesPage> {
  "use cache: remote";
  cacheLife("minutes");
  const q = new URLSearchParams({ limit: String(limit), page: String(page) });
  const lb = gamesLeaderboard(leaderboard);
  if (lb) q.set("leaderboard", lb);
  if (withPlayer) q.set("opponent_profile_id", String(withPlayer));
  return getJson(`/api/v0/players/${profileId}/games?${q}`);
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * How many games a player has played with each civilization, all modes and seasons, with the time of the count.
 * One tiny request per civ (limit=1, read total_count), two at a time with a pause, retried once:
 * aoe4world asked for few requests. Cached for days; the caller adds the games played since `asOf`.
 * Throws when a civ still fails, so a partial count is never cached.
 */
export async function getCivGameCounts(profileId: number, civilizations: string[]): Promise<{ asOf: string; counts: [string, number][] }> {
  "use cache: remote";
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
  "use cache: remote";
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
  "use cache: remote";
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
  "use cache: remote";
  cacheLife("days");
  return getJson(`/players/${profileId}/games/${gameId}/summary?camelize=true`, SUMMARY_TIMEOUT_MS);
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
