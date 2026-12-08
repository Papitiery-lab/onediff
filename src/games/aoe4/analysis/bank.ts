import { tl, analysisLang, lz } from "@/i18n/analysis-lang";
import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";

/**
 * How much unspent resources weigh, by how far the game has gone (Martin, 06/12):
 * - Dark and Feudal Age: a full weight, floating there is never acceptable;
 * - Castle Age: still a fault, a bit less serious (0.6);
 * - Imperial Age: close to normal (upgrades and trebuchets cost a lot, armies are rebuilt in waves);
 * - at the population cap (about 200): almost free, there is nothing left to spend it on.
 *
 * The summary has no population series: population is estimated from the villagers and the
 * military units alive at each moment (one slot each), which is close enough to spot a maxed army.
 */

export const BANK_WEIGHT = { early: 1, castle: 0.6, imperial: 0.2, maxed: 0.05 } as const;
export type BankPhase = keyof typeof BANK_WEIGHT;

/** Estimated population at or above this: the player is maxed out. */
export const MAXED_POP = 180;

/** Bank samples counted from this time on: the opening bank (resources banked for the age-up) is normal. */
export const BANK_FROM = 300;

/**
 * What an age-up costs and how long its landmark takes to build (data.aoe4world, checked 07/12):
 * Feudal 400 food + 200 gold, Castle 1200 + 600, Imperial 2400 + 1200. The resources are paid when
 * the landmark is placed, `build` seconds before the age is reached, so the bank piles up before that.
 */
export const AGE_UP = {
  feudal: { cost: 600, build: 190 },
  castle: { cost: 1800, build: 220 },
  imperial: { cost: 3600, build: 250 },
} as const;
/** Saving for an age-up is normal for this long before the landmark is placed. */
const SAVING = 150;

type AgeTimes = { feudalAt?: number | null; castleAt: number | null; imperialAt: number | null };

/** The age-up cost the player may be saving for at time t: 0 when no age-up is about to start. */
export function ageUpAllowance(t: number, ages: AgeTimes): number {
  const next = (
    [
      [ages.feudalAt, AGE_UP.feudal],
      [ages.castleAt, AGE_UP.castle],
      [ages.imperialAt, AGE_UP.imperial],
    ] as const
  ).find(([at, up]) => at != null && t <= at - up.build + 15 && t >= at - up.build - SAVING);
  return next ? next[1].cost : 0;
}

export type BankSample = { at: number; amount: number; phase: BankPhase; weight: number };

const VILLAGER = /\/units\/(mounted_|gilded_)?villager$|^(mounted_|gilded_)?villager$/;
const isVillager = (icon: string) => VILLAGER.test(icon) || VILLAGER.test(icon.split("/").pop() ?? "");
/** Units that take no population slot or are not army. */
const NOT_POP = /\/(scout|fishing_boat|trade_ship|trader|transport|imperial_official|monk|prelate|imam|shaman|scholar)[^/]*$/;

/** Units alive (one population slot each) at every sample time. */
function populationAt(p: SummaryPlayer, times: number[]): number[] {
  const lives: { born: number; died: number }[] = [];
  for (const b of p.buildOrder) {
    if (b.type !== "Unit") continue;
    if (!isVillager(b.icon) && NOT_POP.test(b.icon)) continue;
    const born = [...b.finished].sort((a, c) => a - c);
    const died = [...b.destroyed].sort((a, c) => a - c);
    born.forEach((t, i) => lives.push({ born: t, died: died[i] ?? Infinity }));
  }
  return times.map((t) => lives.filter((l) => l.born <= t && l.died > t).length);
}

export function bankPhase(t: number, ages: { castleAt: number | null; imperialAt: number | null }, pop: number): BankPhase {
  if (pop >= MAXED_POP) return "maxed";
  if (ages.imperialAt !== null && t >= ages.imperialAt) return "imperial";
  if (ages.castleAt !== null && t >= ages.castleAt) return "castle";
  return "early";
}

/** Every bank sample after 5:00, with its phase and weight. */
export function bankSamples(p: SummaryPlayer, ages: AgeTimes): BankSample[] {
  const r = p.resources;
  const idx = r.timestamps.map((at, i) => ({ at, i })).filter((x) => x.at >= BANK_FROM);
  const pops = populationAt(
    p,
    idx.map((x) => x.at),
  );
  return idx.map(({ at, i }, k) => {
    const total = (r.food[i] ?? 0) + (r.wood[i] ?? 0) + (r.gold[i] ?? 0) + (r.stone[i] ?? 0) + (r.oliveoil?.[i] ?? 0);
    // Saving for an age-up is normal: only what exceeds its cost counts as floating.
    const amount = Math.max(0, total - ageUpAllowance(at, ages));
    const phase = bankPhase(at, ages, pops[k]);
    return { at, amount, phase, weight: BANK_WEIGHT[phase] };
  });
}

export type BankSummary = {
  /** Plain average after 5:00, as shown. */
  average: number;
  /** Average after 5:00 with each sample weighted by its phase: what the analysis judges. */
  weighted: number;
  /** Average bank in each phase the player went through. */
  byPhase: Partial<Record<BankPhase, number>>;
  /** The phase that weighs most in the weighted average. */
  worstPhase: BankPhase;
  /** Highest weighted sample (its real amount), for "up to X at 12:40". */
  peak: { at: number; amount: number; phase: BankPhase };
};

export function bankSummary(samples: BankSample[]): BankSummary | null {
  if (!samples.length) return null;
  const n = samples.length;
  const sums = new Map<BankPhase, { total: number; count: number; weighted: number }>();
  for (const s of samples) {
    const x = sums.get(s.phase) ?? { total: 0, count: 0, weighted: 0 };
    x.total += s.amount;
    x.count += 1;
    x.weighted += s.amount * s.weight;
    sums.set(s.phase, x);
  }
  const byPhase = Object.fromEntries([...sums].map(([k, x]) => [k, Math.round(x.total / x.count)])) as BankSummary["byPhase"];
  const worstPhase = [...sums].sort((a, b) => b[1].weighted - a[1].weighted)[0][0];
  const peak = samples.reduce((a, b) => (b.amount * b.weight > a.amount * a.weight ? b : a));
  return {
    average: Math.round(samples.reduce((s, x) => s + x.amount, 0) / n),
    weighted: Math.round(samples.reduce((s, x) => s + x.amount * x.weight, 0) / n),
    byPhase,
    worstPhase,
    peak: { at: peak.at, amount: peak.amount, phase: peak.phase },
  };
}

/** Weight of the bank at one moment, for readings tied to a time (a fight, a raid). */
export function bankWeightAt(p: SummaryPlayer, t: number, ages: { castleAt: number | null; imperialAt: number | null }): number {
  return BANK_WEIGHT[bankPhase(t, ages, populationAt(p, [t])[0])];
}

export const BANK_PHASE_LABEL: Record<BankPhase, string> = lz(() => ({
  early: tl("avant le Château", "before Castle Age"),
  castle: tl("au Château", "in Castle Age"),
  imperial: tl("en Impérial", "in Imperial Age"),
  maxed: tl("à la population maximale", "at max population"),
}));
