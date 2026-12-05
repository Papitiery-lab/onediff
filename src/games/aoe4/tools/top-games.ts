import { cacheLife } from "next/cache";
import { getLeaderboard } from "../aoe4world/client";
import type { Game, LeaderboardPlayer } from "../aoe4world/types";

/**
 * Best recent games and what the top of the ladder plays, from aoe4world's public API:
 * the ranked 1v1 leaderboard (top 50), then their last 100 games of the last 7 days
 * (/api/v0/games?profile_ids=…). Three requests at most, cached for hours.
 */

export type TopGame = Game & { average_rating?: number | null; ongoing?: boolean };

const USER_AGENT =
  process.env.AOE4WORLD_USER_AGENT ?? "1DIFF/0.1 (+https://github.com/Papitiery-lab/replay-lab)";
const TOP = 50;
const PAGES = 2;

export async function getTopLadder(): Promise<{ players: LeaderboardPlayer[]; games: TopGame[]; since: string }> {
  "use cache";
  cacheLife("hours");
  const players = (await getLeaderboard("rm_solo")).players.slice(0, TOP);
  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString().slice(0, 13) + ":00:00Z";
  const ids = players.map((p) => p.profile_id).join(",");
  const games: TopGame[] = [];
  for (let page = 1; page <= PAGES; page++) {
    const url = `https://aoe4world.com/api/v0/games?leaderboard=rm_1v1&profile_ids=${ids}&since=${since}&limit=50&page=${page}`;
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
    if (!res.ok) break;
    const j = (await res.json()) as { games: TopGame[] };
    games.push(...j.games);
    if (j.games.length < 50) break;
  }
  return { players, games, since };
}

// Games under 3 minutes are early quits, not games worth watching.
const finished = (g: TopGame) => !g.ongoing && (g.duration ?? 0) >= 180 && g.teams.flat().some((t) => t.player.result);
const ratingOf = (g: TopGame) =>
  g.average_rating ?? Math.round(g.teams.flat().reduce((s, t) => s + (t.player.rating ?? 0), 0) / Math.max(1, g.teams.flat().length));

/** Finished games, highest average rating first, without duplicates. */
export function bestGames(games: TopGame[], limit = 20): TopGame[] {
  const seen = new Set<number>();
  return games
    .filter((g) => finished(g) && !seen.has(g.game_id) && seen.add(g.game_id))
    .sort((a, b) => ratingOf(b) - ratingOf(a))
    .slice(0, limit);
}

export type MetaCiv = { civilization: string; picks: number; wins: number; winRate: number; share: number };

/** Civilizations played by the top players in their finished games, most picked first. */
export function topMeta(games: TopGame[], topIds: Set<number>): { civs: MetaCiv[]; games: number; picks: number } {
  const seen = new Set<number>();
  const byCiv = new Map<string, { picks: number; wins: number }>();
  let picks = 0;
  for (const g of games) {
    if (!finished(g) || seen.has(g.game_id)) continue;
    seen.add(g.game_id);
    for (const { player } of g.teams.flat()) {
      if (!topIds.has(player.profile_id)) continue;
      const c = byCiv.get(player.civilization) ?? { picks: 0, wins: 0 };
      c.picks += 1;
      if (player.result === "win") c.wins += 1;
      byCiv.set(player.civilization, c);
      picks += 1;
    }
  }
  const civs = [...byCiv.entries()]
    .map(([civilization, c]) => ({ civilization, ...c, winRate: (c.wins / c.picks) * 100, share: picks ? (c.picks / picks) * 100 : 0 }))
    .sort((a, b) => b.picks - a.picks || b.winRate - a.winRate);
  return { civs, games: seen.size, picks };
}

export const averageRating = ratingOf;
