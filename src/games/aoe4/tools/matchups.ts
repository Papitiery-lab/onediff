import { cacheLife } from "next/cache";
import { AOE4WORLD_HEADERS } from "../aoe4world/user-agent";

/**
 * Civilization against civilization win rates, from aoe4world's public stats
 * (/api/v0/stats/{leaderboard}/matchups). Each row is seen from `civilization`.
 */

export type MatchupStat = {
  civilization: string;
  other_civilization: string;
  win_rate: number;
  win_count: number;
  games_count: number;
  duration_median: number;
};
export type MatchupStats = { leaderboard: string; rating: string | null; patch: string; data: MatchupStat[] };


// Aggregated stats move slowly: cached for hours to keep the load on aoe4world low.
export async function getMatchupStats(leaderboard: string, rating?: string): Promise<MatchupStats> {
  "use cache: remote";
  cacheLife("hours");
  const q = rating ? `?rating=${encodeURIComponent(rating)}` : "";
  const url = `https://aoe4world.com/api/v0/stats/${leaderboard}/matchups${q}`;
  const res = await fetch(url, { headers: AOE4WORLD_HEADERS });
  if (!res.ok) throw new Error(`aoe4world ${res.status} on ${url}`);
  const j = (await res.json()) as MatchupStats;
  return {
    leaderboard: j.leaderboard,
    rating: j.rating,
    patch: j.patch,
    // A matchup nobody played at this rank comes back with win_rate null: leave it out.
    data: j.data.filter((m) => typeof m.win_rate === "number" && m.games_count > 0).map((m) => ({
      civilization: m.civilization,
      other_civilization: m.other_civilization,
      win_rate: m.win_rate,
      win_count: m.win_count,
      games_count: m.games_count,
      duration_median: m.duration_median,
    })),
  };
}

/** Adds up matchups of several rating ranges: games and wins add up, the rate is wins over games. */
export function mergeMatchups(lists: MatchupStat[][]): MatchupStat[] {
  const by = new Map<string, MatchupStat>();
  for (const m of lists.flat()) {
    const k = `${m.civilization}|${m.other_civilization}`;
    const o = by.get(k);
    if (!o) by.set(k, { ...m });
    else {
      const games = o.games_count + m.games_count;
      o.duration_median = (o.duration_median * o.games_count + m.duration_median * m.games_count) / games;
      o.win_count += m.win_count;
      o.games_count = games;
      o.win_rate = (o.win_count / games) * 100;
    }
  }
  return [...by.values()];
}

/** Matchups for "this league and above" (PLUS_RATINGS): one request, or several added up. */
export async function getMatchupStatsPlus(leaderboard: string, ratings: (string | undefined)[]): Promise<MatchupStats> {
  const parts = await Promise.all(ratings.map((r) => getMatchupStats(leaderboard, r)));
  return parts.length === 1 ? parts[0] : { ...parts[parts.length - 1], rating: null, data: mergeMatchups(parts.map((p) => p.data)) };
}

/** Below this many games a matchup is shown greyed out. */
export const MIN_MATCHUP_GAMES = 50;

export type Matrix = { civs: string[]; cell: (row: string, col: string) => MatchupStat | undefined };

/** Square table, civilizations sorted by name (`label`). */
export function matrix(data: MatchupStat[], label: (slug: string) => string): Matrix {
  const byPair = new Map<string, MatchupStat>();
  const civs = new Set<string>();
  for (const m of data) {
    byPair.set(`${m.civilization}|${m.other_civilization}`, m);
    civs.add(m.civilization);
    civs.add(m.other_civilization);
  }
  return {
    civs: [...civs].sort((a, b) => label(a).localeCompare(label(b), "fr")),
    cell: (row, col) => byPair.get(`${row}|${col}`),
  };
}

/** Matchups of one civilization (mirror left out), best first, with enough games. */
export function matchupsOf(data: MatchupStat[], civ: string, minGames = MIN_MATCHUP_GAMES) {
  const rows = data.filter((m) => m.civilization === civ && m.other_civilization !== civ);
  const enough = rows.filter((m) => m.games_count >= minGames).sort((a, b) => b.win_rate - a.win_rate);
  return { all: enough, tooFew: rows.filter((m) => m.games_count < minGames) };
}
