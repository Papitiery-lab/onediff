import type { AxisKey } from "./rating";

/** One finished game as the recap reads it: the 1DIFF rating and its axes (null for a short or unread game). */
export type RecapSample = { rating: number | null; axes: { key: AxisKey; value: number | null }[] | null; result: "win" | "loss" | null };

export type Recap = {
  /** Games with a rating. */
  games: number;
  avg: number;
  /** Average of the newest half minus the oldest half (null under 8 games); positive = improving. */
  trend: number | null;
  /** Axes with their average, weakest first. */
  axes: { key: AxisKey; avg: number; games: number }[];
  /** The up to 3 weakest axes, only those clearly below the best one. */
  weakest: AxisKey[];
  strongest: AxisKey;
  /** Average rating in wins and in losses (null when a side has no game). */
  inWins: number | null;
  inLosses: number | null;
};

/** Under this many rated games a recap says nothing yet. */
export const RECAP_MIN_GAMES = 5;
const TREND_MIN_GAMES = 8;

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** The recap of a player's latest games, newest first. Null when there are too few rated games. */
export function recap(samples: RecapSample[]): Recap | null {
  const rated = samples.filter((s): s is RecapSample & { rating: number } => s.rating !== null);
  if (rated.length < RECAP_MIN_GAMES) return null;
  const sums = new Map<AxisKey, number[]>();
  for (const s of rated) for (const a of s.axes ?? []) if (a.value !== null) sums.set(a.key, [...(sums.get(a.key) ?? []), a.value]);
  const axes = [...sums].map(([key, v]) => ({ key, avg: Math.round(mean(v)), games: v.length })).filter((a) => a.games >= RECAP_MIN_GAMES).sort((a, b) => a.avg - b.avg);
  if (axes.length === 0) return null;
  const best = axes[axes.length - 1];
  const half = Math.floor(rated.length / 2);
  const wins = rated.filter((s) => s.result === "win");
  const losses = rated.filter((s) => s.result === "loss");
  return {
    games: rated.length,
    avg: Math.round(mean(rated.map((s) => s.rating))),
    trend: rated.length >= TREND_MIN_GAMES ? Math.round(mean(rated.slice(0, half).map((s) => s.rating)) - mean(rated.slice(-half).map((s) => s.rating))) : null,
    axes,
    weakest: axes.filter((a) => a.avg <= best.avg - 8).slice(0, 3).map((a) => a.key),
    strongest: best.key,
    inWins: wins.length ? Math.round(mean(wins.map((s) => s.rating))) : null,
    inLosses: losses.length ? Math.round(mean(losses.map((s) => s.rating))) : null,
  };
}
