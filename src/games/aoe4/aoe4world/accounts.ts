// Several aoe4world accounts of one person, shown as one profile.

import { isListedMode, modeOrder } from "./labels";
import type { Game, GamePlayer, ModeStats, Player } from "./types";

/** Reads profile ids from "8916202,22906154", aoe4world links or pasted text. */
export function parseProfileIds(input: string | string[] | undefined, max = 10): number[] {
  const text = Array.isArray(input) ? input.join(",") : (input ?? "");
  const ids = [...text.matchAll(/(?:players\/)?(\d{3,12})/g)].map((m) => Number(m[1]));
  return [...new Set(ids)].slice(0, max);
}

export type ModeTotal = {
  mode: string;
  games: number;
  wins: number;
  winRate: number;
  /** Best current rating among the accounts, with the account that holds it. */
  bestRating?: number;
  bestBy?: string;
  maxRating?: number;
};

const IGNORED = new Set(["rm_1v1", "rm_solo", "rm_team"]);

export function totalsByMode(players: Player[]): ModeTotal[] {
  const byMode = new Map<string, ModeTotal>();
  for (const p of players) {
    for (const [mode, m] of Object.entries(p.modes) as [string, ModeStats][]) {
      if (IGNORED.has(mode) || !isListedMode(mode) || !m.games_count) continue;
      const t = byMode.get(mode) ?? { mode, games: 0, wins: 0, winRate: 0 };
      t.games += m.games_count;
      t.wins += m.wins_count;
      if (m.rating !== undefined && (t.bestRating === undefined || m.rating > t.bestRating)) {
        t.bestRating = m.rating;
        t.bestBy = p.name;
      }
      if (m.max_rating !== undefined) t.maxRating = Math.max(t.maxRating ?? 0, m.max_rating);
      byMode.set(mode, t);
    }
  }
  return [...byMode.values()]
    .map((t) => ({ ...t, winRate: t.games ? (100 * t.wins) / t.games : 0 }))
    .sort((a, b) => modeOrder(a.mode) - modeOrder(b.mode));
}

export type AccountGame = { game: Game; account: number; me: GamePlayer | undefined };

/** All accounts' games in one list, newest first, without duplicates (two accounts in the same game). */
export function mergeGames(lists: { account: number; games: Game[] }[]): AccountGame[] {
  const seen = new Set<number>();
  const out: AccountGame[] = [];
  for (const { account, games } of lists) {
    for (const game of games) {
      if (seen.has(game.game_id)) continue;
      seen.add(game.game_id);
      out.push({ game, account, me: game.teams.flat().find((t) => t.player.profile_id === account)?.player });
    }
  }
  return out.sort((a, b) => b.game.started_at.localeCompare(a.game.started_at));
}

export type CivTotal = { civilization: string; games: number; wins: number; winRate: number };

export function civTotals(games: AccountGame[]): CivTotal[] {
  const by = new Map<string, CivTotal>();
  for (const { me } of games) {
    if (!me) continue;
    const c = by.get(me.civilization) ?? { civilization: me.civilization, games: 0, wins: 0, winRate: 0 };
    c.games += 1;
    if (me.result === "win") c.wins += 1;
    by.set(me.civilization, c);
  }
  return [...by.values()].map((c) => ({ ...c, winRate: (100 * c.wins) / c.games })).sort((a, b) => b.games - a.games);
}
