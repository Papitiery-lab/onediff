import { cacheLife } from "next/cache";
import { getPlayerGames } from "./client";
import type { Game, Player } from "./types";

/**
 * Rating history rebuilt from the games list: every game carries each player's rating
 * (or MMR) at that time. /players/{id} only keeps a short rating_history (about 11 points).
 */

export type RatingMode = { mode: string; filter: string; label: string };

/** Player modes (keys of /players/{id}.modes) and the games list filter for each, in display order: solo, team, then 1v1 → 4v4. */
export const RATING_MODES: RatingMode[] = [
  { mode: "rm_1v1_elo", filter: "rm_1v1", label: "Classé 1v1" },
  { mode: "rm_team", filter: "rm_team", label: "Classé équipe" },
  { mode: "rm_2v2_elo", filter: "rm_2v2", label: "Classé 2v2" },
  { mode: "rm_3v3_elo", filter: "rm_3v3", label: "Classé 3v3" },
  { mode: "rm_4v4_elo", filter: "rm_4v4", label: "Classé 4v4" },
  { mode: "qm_1v1", filter: "qm_1v1", label: "Rapide 1v1" },
  { mode: "qm_2v2", filter: "qm_2v2", label: "Rapide 2v2" },
  { mode: "qm_3v3", filter: "qm_3v3", label: "Rapide 3v3" },
  { mode: "qm_4v4", filter: "qm_4v4", label: "Rapide 4v4" },
];

export type RatingPoint = {
  t: number;
  gameId: number;
  account: number;
  rating: number;
  diff: number | null;
  result: "win" | "loss" | null;
  /** Average rating of the opposing team, when known. */
  opponents: number | null;
  civilization: string;
};

const value = (p: { rating?: number | null; mmr?: number | null }) => p.rating ?? p.mmr ?? null;

/** One point per game of `account`, oldest first. */
export function pointsFromGames(games: Game[], account: number): RatingPoint[] {
  const out: RatingPoint[] = [];
  for (const g of games) {
    const myTeam = g.teams.find((team) => team.some((t) => t.player.profile_id === account));
    const me = myTeam?.find((t) => t.player.profile_id === account)?.player;
    const rating = me && value(me);
    if (!me || rating == null) continue;
    const foes = g.teams
      .filter((team) => team !== myTeam)
      .flat()
      .map((t) => value(t.player))
      .filter((r): r is number => r != null);
    out.push({
      t: Date.parse(g.started_at),
      gameId: g.game_id,
      account,
      rating,
      diff: me.rating_diff ?? me.mmr_diff ?? null,
      result: me.result,
      opponents: foes.length ? Math.round(foes.reduce((a, b) => a + b, 0) / foes.length) : null,
      civilization: me.civilization,
    });
  }
  return out.sort((a, b) => a.t - b.t);
}

const PER_PAGE = 50;
/** At most 4 pages (200 games) per account and mode: enough for a curve, light on aoe4world. */
const MAX_PAGES = 4;

export async function getRatingHistory(account: number, filter: string): Promise<RatingPoint[]> {
  "use cache: remote";
  cacheLife("hours");
  const games: Game[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await getPlayerGames(account, { limit: PER_PAGE, page, leaderboard: filter });
    games.push(...res.games);
    if (res.games.length < PER_PAGE) break;
  }
  return pointsFromGames(games, account);
}

/** Modes played by at least one of the accounts, in display order. */
export function playedModes(players: Player[]): (RatingMode & { games: number })[] {
  return RATING_MODES.map((m) => ({
    ...m,
    games: players.reduce((n, p) => n + ((p.modes as Record<string, { games_count?: number } | undefined>)[m.mode]?.games_count ?? 0), 0),
  }))
    .filter((m) => m.games > 0);
}
