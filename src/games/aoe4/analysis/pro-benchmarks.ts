import DATA from "@/games/aoe4/data/pro-benchmarks.json";

/**
 * Reference marks from strong players (Conqueror, ranked 1v1), per civilization and per matchup,
 * collected by scripts/aoe4-pro-collect.mjs and aggregated by scripts/aoe4-pro-aggregate.mjs
 * (source: aoe4world.com, with their agreement). Several plans win at the top, so a mark is a
 * range (p25 to p75) and never a single "right" value; a plan that differs but wins is not a mistake.
 */
export type Range = { p25: number; med: number; p75: number; n: number };
export type MarkName =
  | "feudal" | "castle" | "imperial"
  | "villagers5" | "villagers8" | "villagers10" | "villagers12" | "mounted10"
  | "army7" | "army10" | "army12" | "firstArmy" | "secondTc" | "duration";
export type Benchmark = { games: number; players: number; winRate: number } & Partial<Record<MarkName, Range>>;
type CivBenchmark = Benchmark & { matchups: Record<string, Benchmark> };

const CIVS = (DATA as unknown as { civs: Record<string, CivBenchmark> }).civs;
export const PRO_BENCHMARKS_INFO = DATA as unknown as { generatedAt: string; patches: number[]; games: number };

/** Games needed before a matchup is shown on its own rather than the civilization's overall marks. */
const MIN_MATCHUP_GAMES = 5;

export type BenchmarkFor = { scope: "matchup" | "civ"; opponent: string | null; benchmark: Benchmark };

/** The marks to compare with: the matchup when enough games back it, else the civilization overall. Null when unknown. */
export function proBenchmarkFor(civ: string, opponent: string | null): BenchmarkFor | null {
  const c = CIVS[civ];
  if (!c) return null;
  const m = opponent ? c.matchups[opponent] : undefined;
  if (m && m.games >= MIN_MATCHUP_GAMES) return { scope: "matchup", opponent, benchmark: m };
  const { matchups: _ignored, ...overall } = c;
  return { scope: "civ", opponent: null, benchmark: overall };
}

/** Where a value sits against a range: inside the strong players' usual range, or clearly under/over it. */
export function placeInRange(value: number, r: Range): "below" | "within" | "above" {
  return value < r.p25 ? "below" : value > r.p75 ? "above" : "within";
}
