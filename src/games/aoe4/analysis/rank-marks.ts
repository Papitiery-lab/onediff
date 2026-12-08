import DATA from "@/games/aoe4/data/rank-marks.json";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import type { AgeupKind, RankGroup } from "./age-benchmark";
import { villagerTimes } from "./villagers";
import { isVillagerKey } from "./unit-kinds";
import { itemKey } from "./game";

/**
 * Marks of the WINNERS of each rank and mode, from the 08/12 large-scale audit (scripts/aoe4-audit,
 * 1 832 ranked games of patch 17.1, from Bronze to Conqueror, 1v1 to 4v4). They answer
 * "what do the players who win at my rank do, and the rank above?", in the site's "on te dit comment" voice.
 * Only measures that separate winners from losers in the audit are kept (see docs/aoe4-audit-0812.md).
 */
export type Bracket = "bronze-argent" | "or" | "platine" | "diamant" | "conquerant";
export type MarkKey = "v15" | "income10" | "bank" | "vLost20" | "apm";
export type Range = { n: number; p25: number; med: number; p75: number };
type ModeKey = "rm_1v1" | "rm_2v2" | "rm_3v3" | "rm_4v4";
type Data = { generatedAt: string; patch: string; games: number; modes: Record<ModeKey, Record<Bracket, { games: number; winners: Partial<Record<string, Range>> }>> };

const data = DATA as unknown as Data;
export const BRACKETS: Bracket[] = ["bronze-argent", "or", "platine", "diamant", "conquerant"];
/** Lower is better for these. */
export const LOWER_IS_BETTER: Record<MarkKey, boolean> = { v15: false, income10: false, bank: true, vLost20: true, apm: false };
export const SHOWN: MarkKey[] = ["v15", "income10", "bank", "vLost20", "apm"];
/** Under this many winners, a median says little: the mark is left out. */
export const MIN_WINNERS = 25;

export function bracketOf(rank: RankGroup | null | undefined): Bracket | null {
  if (!rank) return null;
  return ({ bronze: "bronze-argent", silver: "bronze-argent", gold: "or", platinum: "platine", diamond: "diamant", conqueror: "conquerant" } as const)[rank];
}

const modeOf = (kind: AgeupKind): ModeKey => (kind === "rm_solo" ? "rm_1v1" : kind);

export function winnersRange(kind: AgeupKind, bracket: Bracket, key: MarkKey | "idleMissed"): Range | null {
  const r = data.modes[modeOf(kind)]?.[bracket]?.winners[key];
  return r && r.n >= MIN_WINNERS ? r : null;
}

/**
 * What the winners at Conqueror also leave on the table in that mode (town center idle, estimated):
 * the town-center rule only counts what goes beyond it. Their median is not zero: estimates and
 * deliberate stops (age-ups, a second town center coming up) are in it.
 */
export function idleBaseline(kind: AgeupKind): number {
  return winnersRange(kind, "conquerant", "idleMissed")?.med ?? 0;
}

const SLOW_VILLAGERS = new Set(["jin_dynasty", "order_of_the_dragon"]);
const by = (L: number[], t: number) => L.filter((x) => x > 0 && x <= t).length;

/** The viewer's own measures, computed the way the audit computed them (extract.audit.ts). */
export function myMarks(p: SummaryPlayer, summary: GameSummary, income10: number | null, averageBank: number | null): Partial<Record<MarkKey, number>> {
  const out: Partial<Record<MarkKey, number>> = {};
  const d = summary.duration;
  // Jin mounted villagers (35 s) and Order of the Dragon gilded villagers come slower: their counts
  // (16-17 at 10:00 for the Jin) can't be held against the winners of every civilization.
  if (d >= 900 && !SLOW_VILLAGERS.has(p.civilization)) out.v15 = by(villagerTimes(p), 900);
  if (d >= 600 && income10 !== null) out.income10 = income10;
  if (averageBank !== null) out.bank = Math.round(averageBank);
  if (d >= 1200)
    out.vLost20 = p.buildOrder.filter((b) => b.type === "Unit" && isVillagerKey(itemKey(b.icon))).flatMap((b) => b.destroyed).filter((t) => t <= 1200).length;
  if (Number(p.apm) > 0) out.apm = Number(p.apm);
  return out;
}

export type RankRow = { key: MarkKey; mine: number; here: Range; above: Range | null; verdict: "ahead" | "par" | "behind" };

/**
 * One row per measure: the viewer against the winners of their rank (p25–p75) and the median of the
 * winners one rank above (the next step). "ahead" = better than 3 winners in 4 at their rank.
 */
export function rankRows(kind: AgeupKind, rank: RankGroup | null, mine: Partial<Record<MarkKey, number>>): { bracket: Bracket; next: Bracket | null; rows: RankRow[] } | null {
  const bracket = bracketOf(rank);
  if (!bracket) return null;
  const i = BRACKETS.indexOf(bracket);
  const next = i < BRACKETS.length - 1 ? BRACKETS[i + 1] : null;
  const rows = SHOWN.flatMap((key): RankRow[] => {
    const v = mine[key];
    const here = winnersRange(kind, bracket, key);
    if (v === undefined || !here) return [];
    const low = LOWER_IS_BETTER[key];
    const better = (a: number, b: number) => (low ? a < b : a > b);
    const verdict = better(v, low ? here.p25 : here.p75) ? "ahead" : better(low ? here.p75 : here.p25, v) ? "behind" : "par";
    return [{ key, mine: v, here, above: next ? winnersRange(kind, next, key) : null, verdict }];
  });
  return rows.length ? { bracket, next, rows } : null;
}

export const RANK_MARKS_META = { generatedAt: data.generatedAt, patch: data.patch, games: data.games };
