import { LEAGUE_TIERS, type LeagueTier } from "./leagues";

/**
 * Game habits on the shared engine (Martin, 07/12/2026): each game measures a few habits per match (AoE IV:
 * production gaps, villagers lost; LoL: deaths, KDA, kill participation, vision), averaged over the last matches.
 * A habit reaches a tier (Bronze → Conquérant) when its average passes the thresholds; the tier reached is kept as
 * a badge, and the series draws a curve on the Progression page.
 */

export type HabitDef<G, K extends string = string> = {
  key: K;
  /** True when a smaller value is better (idle time, deaths, a faster Feudal). */
  lowerIsBetter: boolean;
  /** Thresholds for Bronze → Conquérant, in the order of the tiers. */
  tiers: [number, number, number, number, number, number];
  value: (g: G) => number | null;
};

export const HABIT_WINDOW = 10;
export const HABIT_MIN_GAMES = 5;

export type HabitReading<K extends string = string> = {
  key: K;
  /** Average over the last games that measured it, null before HABIT_MIN_GAMES. */
  average: number | null;
  games: number;
  /** Tier reached, null before Bronze. */
  tier: LeagueTier | null;
  /** The value to reach for the next tier, null at the top. */
  next: { tier: LeagueTier; target: number } | null;
  /** Average of the HABIT_WINDOW games before the last ones. */
  before: number | null;
  /** True when the average is better than the window before. */
  improving: boolean | null;
};

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Index (0 = Bronze) of the best tier an average reaches, -1 before Bronze. */
export function habitTier<G>(def: HabitDef<G>, value: number): number {
  let n = -1;
  def.tiers.forEach((t, i) => {
    if (def.lowerIsBetter ? value <= t : value >= t) n = i;
  });
  return n;
}

/**
 * Every habit from games listed newest first, averaged over the last `window` games (AoE IV: the whole season).
 * `before` is the window before; with a season-long window there is none.
 */
export function readHabits<G, K extends string>(defs: HabitDef<G, K>[], games: G[], window = HABIT_WINDOW): HabitReading<K>[] {
  return defs.map((def) => {
    const values = games.map(def.value).filter((v): v is number => v !== null);
    const recent = values.slice(0, window);
    const older = values.slice(window, 2 * window);
    const average = recent.length >= HABIT_MIN_GAMES ? mean(recent) : null;
    const before = older.length >= HABIT_MIN_GAMES ? mean(older) : null;
    const i = average === null ? -1 : habitTier(def, average);
    return {
      key: def.key,
      average: average === null ? null : round1(average),
      games: recent.length,
      tier: i >= 0 ? LEAGUE_TIERS[i] : null,
      next: i + 1 < def.tiers.length ? { tier: LEAGUE_TIERS[i + 1], target: def.tiers[i + 1] } : null,
      before: before === null ? null : round1(before),
      improving: average === null || before === null ? null : def.lowerIsBetter ? average < before : average > before,
    };
  });
}

export type SeriesPoint = { at: string; value: number; average: number };

/** The curve of a habit: each game's value, oldest first, with the average of the last HABIT_WINDOW games up to it. */
export function habitSeries<G extends { at: string }>(games: G[], def: HabitDef<G>): SeriesPoint[] {
  const ordered = [...games].reverse().flatMap((g) => {
    const v = def.value(g);
    return v === null ? [] : [{ at: g.at, value: v }];
  });
  return ordered.map((p, i) => ({ ...p, average: round1(mean(ordered.slice(Math.max(0, i - HABIT_WINDOW + 1), i + 1).map((x) => x.value)) ?? p.value) }));
}
