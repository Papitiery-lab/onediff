import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import type { Axis, FactsById, Goal } from "@/games/aoe4/coach/coach";
import { weekRecap, type WeekRecap } from "./week-recap";

/**
 * « Ma semaine » (Martin, 25/12): one week of the plan in four parts, for all the plan's civilizations or one of them.
 * The week in figures, what worked, what did not, and the one thing to work on. Pure: read from games, their facts,
 * the goals of the week and the axes of the review, all of which the progress page already knows how to load.
 */

/** Under this many games in the selection, « what worked » and « what did not » say so instead of guessing. */
export const WEEK_MIN_GAMES = 3;

/** Axes where a smaller figure is the better one (resources left unspent, villagers lost). */
export const LOWER_IS_BETTER: Axis["key"][] = ["bank", "vLost20"];

export type DayTally = { wins: number; losses: number };
export type CivWeek = { civ: string; games: number; wins: number; losses: number };
/** One line of « what worked » or « what did not »: a goal with its game-by-game hits, or an axis against the rank. */
export type WeekPoint =
  | { kind: "goal"; key: string; title: string; hits: boolean[]; done: boolean; last: number | null; unit: string }
  | { kind: "axis"; key: Axis["key"]; label: string; value: number; ref: number; display: string; lower: boolean };

export type WeekReview = {
  recap: WeekRecap;
  /** Monday to Sunday. */
  days: DayTally[];
  civs: CivWeek[];
  best: { rating: number; civ: string; map: string; gameId: number; account: number; day: number } | null;
  /** False under WEEK_MIN_GAMES games: the two lists below are then empty. */
  enough: boolean;
  missing: number;
  worked: WeekPoint[];
  toReview: WeekPoint[];
  /** The weakest axis: the one thing to work on. */
  next: Axis | null;
};

/** The Monday 00:00 (Paris) `back` weeks before the one `monday` starts, and the Monday after it. */
export function weekBounds(monday: Date, back: number): { from: Date; to: Date } {
  const WEEK = 7 * 24 * 3600 * 1000;
  // Paris changes its clock on Sunday nights, so a Monday-to-Monday step can be an hour off: land on the Monday's own midnight.
  const at = (ms: number) => {
    const d = new Date(ms);
    const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(d));
    return new Date(ms - (h > 12 ? h - 24 : h) * 3600 * 1000);
  };
  return { from: at(monday.getTime() - back * WEEK), to: at(monday.getTime() - (back - 1) * WEEK) };
}

/** 0 = Monday … 6 = Sunday, in Paris. */
export function parisWeekday(d: Date): number {
  const name = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short" }).format(d);
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(name);
}

export function weekReview(week: AccountGame[], earlier: AccountGame[], facts: FactsById, goals: Goal[], axes: Axis[]): WeekReview {
  const recap = weekRecap(week, earlier, facts, goals);
  const days: DayTally[] = Array.from({ length: 7 }, () => ({ wins: 0, losses: 0 }));
  const civs = new Map<string, CivWeek>();
  for (const g of week) {
    const r = g.me?.result;
    if (r !== "win" && r !== "loss") continue;
    const day = days[parisWeekday(new Date(g.game.started_at))];
    if (day) day[r === "win" ? "wins" : "losses"]++;
    const civ = g.me?.civilization;
    if (!civ) continue;
    const row = civs.get(civ) ?? { civ, games: 0, wins: 0, losses: 0 };
    row.games++;
    row[r === "win" ? "wins" : "losses"]++;
    civs.set(civ, row);
  }
  const rated = week
    .map((g) => ({ g, r: facts.get(g.game.game_id)?.extra?.rating ?? null }))
    .filter((x): x is { g: AccountGame; r: number } => x.r !== null)
    .sort((a, b) => b.r - a.r)[0];
  const best = rated
    ? { rating: rated.r, civ: rated.g.me?.civilization ?? "", map: rated.g.game.map, gameId: rated.g.game.game_id, account: rated.g.account, day: parisWeekday(new Date(rated.g.game.started_at)) }
    : null;

  const played = recap.wins + recap.losses;
  const enough = played >= WEEK_MIN_GAMES;
  const worked: WeekPoint[] = [];
  const toReview: WeekPoint[] = [];
  if (enough) {
    // Goals checked game by game: a goal hit in at least half of its games worked, the others are to try again.
    for (const g of goals) {
      const hits = g.results ?? [];
      if (hits.length === 0) continue;
      const point: WeekPoint = { kind: "goal", key: g.key, title: g.title, hits, done: g.done, last: g.curve?.values.at(-1) ?? null, unit: g.curve?.unit ?? "" };
      (g.done || 2 * hits.filter(Boolean).length >= hits.length ? worked : toReview).push(point);
    }
    // Axes read against the winners of the rank: the best one at or above their median, the weakest one under it.
    const ranked = axes.filter((x) => x.ref !== undefined).sort((a, b) => b.score - a.score);
    const top = ranked[0];
    const low = ranked.at(-1);
    const axis = (x: Axis): WeekPoint => ({ kind: "axis", key: x.key, label: x.label, value: x.value, ref: x.ref!, display: x.display, lower: LOWER_IS_BETTER.includes(x.key) });
    if (top && top.score >= 50) worked.unshift(axis(top));
    if (low && low.score < 50 && low !== top) toReview.unshift(axis(low));
  }
  const next = [...axes].sort((a, b) => a.score - b.score)[0] ?? null;
  return { recap, days, civs: [...civs.values()].sort((a, b) => b.games - a.games), best, enough, missing: Math.max(0, WEEK_MIN_GAMES - played), worked, toReview, next };
}
