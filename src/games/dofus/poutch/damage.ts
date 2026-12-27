import type { Hit } from "../spell-damage";

/**
 * Damage module of the Poutch. Kept apart on purpose: the formula below is PROVISIONAL
 * (working hypothesis, not yet checked against real Dofus 3 hits) and every number shown
 * with it must be labelled so. Replace `hit` once the calibration trials are in.
 */
export const PROVISIONAL = true;

export type Element = "neutral" | "earth" | "fire" | "water" | "air";
export type PerElement = Record<Element, number>;
export type Attacker = {
  chars: PerElement;
  power: number;
  damage: number;
  elementDamage: PerElement;
  critDamage: number;
  /** % bonuses: on spells, on weapon hits, and by distance to the target. */
  spellPct: number;
  weaponPct: number;
  meleePct: number;
  rangedPct: number;
  /** % on the final damage (passives of Dofus and legendary items). */
  finalPct?: number;
};
export type Target = { resistPct: PerElement; resistFlat: PerElement };
/** How the hit is given: beside the target, critical, with the weapon instead of a spell. */
export type HitWith = { melee?: boolean; crit?: boolean; weapon?: boolean; /** Cells between the aimed cell and the target. */ away?: number };
export type Range3 = { min: number; avg: number; max: number };

const FOUR: Element[] = ["earth", "fire", "water", "air"];
/** The element a "best element" spell uses: the highest characteristic (earth, fire, water, air on a tie). */
export const bestElement = (chars: PerElement): Element => FOUR.reduce((b, e) => (chars[e] > chars[b] ? e : b), "earth" as Element);
export const worstElement = (chars: PerElement): Element => FOUR.reduce((b, e) => (chars[e] < chars[b] ? e : b), "earth" as Element);
const NAME: Record<Hit["el"], Element | "best" | "worst"> = { w: "water", e: "earth", a: "air", f: "fire", n: "neutral", b: "best", z: "worst" };
export const elementOf = (el: Hit["el"], chars: PerElement): Element => {
  const e = NAME[el];
  return e === "best" ? bestElement(chars) : e === "worst" ? worstElement(chars) : e;
};

/** base × (100 + characteristic + power) / 100, + flat damage, × % bonuses, then target resistances. */
export function hit(base: number, el: Element, a: Attacker, t: Target, o: HitWith = {}): number {
  const raw = (base * (100 + a.chars[el] + a.power)) / 100 + a.damage + a.elementDamage[el] + (o.crit ? a.critDamage : 0);
  const boosted = raw * (1 + (o.weapon ? a.weaponPct : a.spellPct) / 100) * (1 + (o.melee ? a.meleePct : a.rangedPct) / 100) * (1 + (a.finalPct ?? 0) / 100);
  return Math.max(0, Math.floor(boosted * (1 - Math.min(t.resistPct[el], 50) / 100) - t.resistFlat[el]));
}

/** What a spell deals: its lines added up, or for a random spell from the weakest line to the strongest. */
export function spellHit(hits: Hit[], random: boolean, a: Attacker, t: Target, o: HitWith = {}): Range3 | null {
  if (!hits.length) return null;
  const lines = hits.map((h) => {
    const el = elementOf(h.el, a.chars);
    const kept = (10 - Math.min(o.away ?? 0, h.steps ?? 0)) / 10;
    return [Math.floor(hit(h.min, el, a, t, o) * kept), Math.floor(hit(h.max, el, a, t, o) * kept)];
  });
  const min = random ? Math.min(...lines.map((l) => l[0])) : lines.reduce((n, l) => n + l[0], 0);
  const max = random ? Math.max(...lines.map((l) => l[1])) : lines.reduce((n, l) => n + l[1], 0);
  return { min, max, avg: Math.round((min + max) / 2) };
}
