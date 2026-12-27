/**
 * Damage module of the Poutch. Kept apart on purpose: the formula below is PROVISIONAL
 * (working hypothesis, not yet checked against real Dofus 3 hits) and every number shown
 * with it must be labelled so. Replace `hit` once the calibration trials are in.
 */
export const PROVISIONAL = true;

export type Element = "neutral" | "earth" | "fire" | "water" | "air";
export type Attacker = { power: number; damage: number; elementDamage: Record<Element, number>; spellDamagePct: number; chars: Record<Element, number> };

/** The element a "best element" spell uses: the highest characteristic (earth, fire, water, air on a tie). */
export function bestElement(chars: Record<Element, number>): Element {
  return (["earth", "fire", "water", "air"] as Element[]).reduce((b, e) => (chars[e] > chars[b] ? e : b), "earth" as Element);
}
export type Target = { resistPct: Record<Element, number>; resistFlat: Record<Element, number> };
export type Range3 = { min: number; avg: number; max: number };

/** base × (100 + characteristic + power) / 100, + flat damage, then target resistances. */
export function hit(base: number, el: Element, a: Attacker, t: Target): number {
  const raw = (base * (100 + a.chars[el] + a.power)) / 100 + a.damage + a.elementDamage[el];
  const boosted = raw * (1 + a.spellDamagePct / 100);
  const reduced = boosted * (1 - Math.min(t.resistPct[el], 50) / 100) - t.resistFlat[el];
  return Math.max(0, Math.floor(reduced));
}

export function hitRange(min: number, max: number, el: Element, a: Attacker, t: Target): Range3 {
  const lo = hit(min, el, a, t);
  const hi = hit(max, el, a, t);
  return { min: lo, max: hi, avg: Math.round((lo + hi) / 2) };
}
