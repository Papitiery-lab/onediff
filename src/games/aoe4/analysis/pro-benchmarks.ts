import DATA from "@/games/aoe4/data/pro-benchmarks.json";
import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { computeFacts } from "./aoe4";
import { militaryLives } from "./army";
import { townCenterSummary, villagerTimes } from "./villagers";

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
  const overall: Benchmark = { ...c };
  delete (overall as Partial<CivBenchmark>).matchups;
  return { scope: "civ", opponent: null, benchmark: overall };
}

/** Where a value sits against a range: inside the strong players' usual range, or clearly under/over it. */
export function placeInRange(value: number, r: Range): "below" | "within" | "above" {
  return value < r.p25 ? "below" : value > r.p75 ? "above" : "within";
}

// ---- The player's game against the benchmark ----

export type School = "boom" | "pressure";
/** The second town center within 10 minutes is the boom school; later or never, the pressure school. */
export const SCHOOL_TC_SECONDS = 600;

export type MarkRow = { key: MarkName; mine: number; range: Range; place: "below" | "within" | "above" };

/** The marks of a player's game that the benchmark covers (a mark the game was too short for is left out). */
export function playerMarks(p: SummaryPlayer, duration: number): Partial<Record<MarkName, number>> {
  const f = computeFacts(p);
  const vil = villagerTimes(p);
  const born = militaryLives(p).map((l) => l.born).filter((t) => t > 0);
  const by = (L: number[], t: number) => L.filter((x) => x <= t).length;
  const out: Partial<Record<MarkName, number>> = {};
  if (f.feudalAt !== null) out.feudal = f.feudalAt;
  if (f.castleAt !== null) out.castle = f.castleAt;
  if (duration >= 300) out.villagers5 = by(vil, 300);
  if (duration >= 480) out.villagers8 = by(vil, 480);
  if (duration >= 600) out.villagers10 = by(vil, 600);
  if (duration >= 420) out.army7 = by(born, 420);
  if (duration >= 600) out.army10 = by(born, 600);
  if (born.length) out.firstArmy = Math.min(...born);
  const tc = townCenterSummary(p).secondAt;
  if (tc !== null) out.secondTc = tc;
  return out;
}

export const SHOWN_MARKS: MarkName[] = ["feudal", "castle", "villagers8", "villagers10", "firstArmy", "army7", "army10", "secondTc"];

export function markRows(mine: Partial<Record<MarkName, number>>, b: Benchmark): MarkRow[] {
  return SHOWN_MARKS.flatMap((key) => {
    const range = b[key];
    const v = mine[key];
    return range && v !== undefined ? [{ key, mine: v, range, place: placeInRange(v, range) }] : [];
  });
}

export type PlanReading = { school: School; eco: "below" | "within" | "above" | null; army: "below" | "within" | "above" | null };

/** The plan read from the army and the economy at 10 minutes, not from when the ages were reached. */
export function readPlan(mine: Partial<Record<MarkName, number>>, b: Benchmark): PlanReading {
  const rows = markRows(mine, b);
  const place = (k: MarkName) => rows.find((r) => r.key === k)?.place ?? null;
  const tc = mine.secondTc;
  return { school: tc !== undefined && tc <= SCHOOL_TC_SECONDS ? "boom" : "pressure", eco: place("villagers10"), army: place("army10") };
}

export type Schools = { boom: Benchmark; pressure: Benchmark };
/** The two schools of a civilization when both are common enough among strong players. */
export function schoolsFor(civ: string): Schools | null {
  return (CIVS[civ] as unknown as { schools?: Schools } | undefined)?.schools ?? null;
}
