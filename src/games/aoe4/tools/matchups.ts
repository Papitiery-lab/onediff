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
