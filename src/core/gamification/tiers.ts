/**
 * Shared tier engine for 1DIFF badges (every game uses it, each with its own thresholds and names).
 * A tier ladder never ends: past the last threshold, the top tier keeps gaining levels (Conquérant II, III…).
 */

export type Locale = "fr" | "en";

export type TierDef = {
  /** Stable key, also used for colours (bronze, silver, gold, platinum, diamond, conqueror). */
  key: string;
  /** Count needed to reach this tier. */
  min: number;
  label: Record<Locale, string>;
};

export type Ladder = {
  tiers: TierDef[];
  /** Extra count needed for each new level of the top tier (Conquérant II, III…). */
  topStep: number;
};

export type TierProgress = {
  count: number;
  /** Reached tier, or null before the first one. */
  tier: TierDef | null;
  /** 1 for every tier, 2, 3… for the repeated top tier. */
  level: number;
  /** Count at which the current step started (0 before the first tier). */
  from: number;
  /** Count needed for the next step. */
  to: number;
  /** Name of the next step, e.g. "Or" or "Conquérant III". */
  next: { key: string; level: number };
};

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
export const roman = (n: number) => ROMAN[n] ?? String(n);

/** Where a count stands on a ladder. Thresholds must be sorted in increasing order. */
export function tierFor(ladder: Ladder, count: number): TierProgress {
  const { tiers, topStep } = ladder;
  const n = Math.max(0, Math.floor(count));
  const top = tiers[tiers.length - 1];
  if (n >= top.min) {
    const level = 1 + Math.floor((n - top.min) / topStep);
    const from = top.min + (level - 1) * topStep;
    return { count: n, tier: top, level, from, to: from + topStep, next: { key: top.key, level: level + 1 } };
  }
  let i = -1;
  while (i + 1 < tiers.length && n >= tiers[i + 1].min) i++;
  const nextTier = tiers[i + 1];
  return {
    count: n,
    tier: i >= 0 ? tiers[i] : null,
    level: 1,
    from: i >= 0 ? tiers[i].min : 0,
    to: nextTier.min,
    next: { key: nextTier.key, level: 1 },
  };
}

/** Display name of a step: "Or", "Conquérant II". */
export function stepLabel(ladder: Ladder, key: string, level: number, locale: Locale = "fr"): string {
  const t = ladder.tiers.find((x) => x.key === key);
  const name = t?.label[locale] ?? key;
  return level > 1 ? `${name} ${roman(level)}` : name;
}

/** The usual metal ladder (Bronze → Conquérant), with the counts each game chooses. */
export function metalLadder(mins: [number, number, number, number, number, number], topStep: number): Ladder {
  const names: [string, string, string][] = [
    ["bronze", "Bronze", "Bronze"],
    ["silver", "Argent", "Silver"],
    ["gold", "Or", "Gold"],
    ["platinum", "Platine", "Platinum"],
    ["diamond", "Diamant", "Diamond"],
    ["conqueror", "Conquérant", "Conqueror"],
  ];
  return { tiers: names.map(([key, fr, en], i) => ({ key, min: mins[i], label: { fr, en } })), topStep };
}
