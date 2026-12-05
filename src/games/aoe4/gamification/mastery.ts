import { metalLadder, stepLabel, tierFor, type Locale, type TierProgress } from "@/core/gamification/tiers";

/**
 * Civilization mastery for AoE IV: games played with a civ, on fixed thresholds (validated by Martin, 05/12/2026).
 * Bronze 10, Silver 25, Gold 50, Platinum 100, Diamond 250, Conqueror 500, then a new Conqueror level every 500.
 * Masteries are kept forever: a count of games only grows.
 */
export const MASTERY_LADDER = metalLadder([10, 25, 50, 100, 250, 500], 500);

export type CivMastery = TierProgress & { civilization: string };

/** One mastery per civilization from summed game counts, most played first; civs never played are left out. */
export function masteries(counts: Map<string, number>): CivMastery[] {
  return [...counts]
    .filter(([, n]) => n > 0)
    .map(([civilization, n]) => ({ civilization, ...tierFor(MASTERY_LADDER, n) }))
    .sort((a, b) => b.count - a.count || a.civilization.localeCompare(b.civilization));
}

/** Adds the counts of several accounts (a player's own accounts only). */
export function sumCounts(perAccount: Map<string, number>[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const m of perAccount) for (const [civ, n] of m) out.set(civ, (out.get(civ) ?? 0) + n);
  return out;
}

/** Name of the reached tier ("Or", "Conquérant II") or null before bronze. */
export function masteryName(m: TierProgress, locale: Locale = "fr"): string | null {
  return m.tier ? stepLabel(MASTERY_LADDER, m.tier.key, m.level, locale) : null;
}

/** Positive next-step line: "Encore 12 parties pour l'Or". */
export function nextStepLine(m: TierProgress, locale: Locale = "fr"): string {
  const left = m.to - m.count;
  const name = stepLabel(MASTERY_LADDER, m.next.key, m.next.level, locale);
  if (locale === "en") return `${left} more game${left > 1 ? "s" : ""} to ${name}`;
  const article = /^[AEIOUÉ]/.test(name) ? "l'" : "le ";
  return `Encore ${left} partie${left > 1 ? "s" : ""} pour ${article}${name}`;
}
