import type { Hit } from "../spell-damage";
import type { Sprung } from "./moves";

/**
 * Damage module of the Poutch. Seven real spell hits of 28/12/2026 on a target with no resistance come out exact
 * (calibration.test.ts). Still PROVISIONAL, and labelled so, for what no real hit has checked yet: resistances,
 * weapon hits, and the loss of damage away from the centre of a zone.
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
  /** Power for the weapon alone (Weapon Skill). */
  weaponPower?: number;
  meleePct: number;
  rangedPct: number;
  /** % on the final damage: spells, passives of Dofus and legendary items. */
  finalPct?: number;
  /** Pushback damage, and the level it also grows with. */
  pushDamage?: number;
  level?: number;
  /** Bonuses for traps only: power, and flat damage. */
  trapPower?: number;
  trapDamage?: number;
};
export type Target = { resistPct: PerElement; resistFlat: PerElement; /** Pushback resistance. */ resistPush?: number; /** What the training dummy keeps out: flat on a critical hit, % beside it and from afar. In a fight, `strikeIn` counts them itself. */ held?: { crit: number; melee: number; ranged: number }; /** % more damage taken, from the bonuses cast on it. */ taken?: number };
/** How the hit is given: beside the target, critical, with the weapon instead of a spell. */
export type HitWith = { melee?: boolean; crit?: boolean; weapon?: boolean; /** Cells between the aimed cell and the target. */ away?: number; /** Base damage added to each line. */ base?: number; /** Share of its MP the attacker has left (all of them unless said). */ mp?: number };
const whole = (n: number, a: Attacker, t: Target) => n * (1 + (a.finalPct ?? 0) / 100) * (1 + (t.taken ?? 0) / 100);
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
  const raw = (base * (100 + a.chars[el] + a.power + (o.weapon ? (a.weaponPower ?? 0) : 0))) / 100 + a.damage + a.elementDamage[el] + (o.crit ? a.critDamage : 0);
  const boosted = raw * (1 + (o.weapon ? a.weaponPct : a.spellPct) / 100) * (1 + (o.melee ? a.meleePct : a.rangedPct) / 100);
  return Math.max(0, Math.floor(whole(boosted, a, t) * (1 - Math.min(t.resistPct[el], 50) / 100) - t.resistFlat[el]));
}

/**
 * Damage of a push stopped by an obstacle, for the cells left to go. Formula given by the community since update 2.17
 * (jeuxvideo.com forum 2017, raceko.wifeo.com). Two real hits of 28/12/2026 agree (98 and 84, see calibration.test.ts), as long as
 * the number is cut to a whole one before the % on the final damage. Still to check: pushback resistance.
 */
export const pushHit = (cells: number, a: Attacker, t: Target) =>
  cells <= 0 ? 0 : Math.max(0, Math.floor(whole(Math.floor((((a.level ?? 200) / 2 + (a.pushDamage ?? 0) - (t.resistPush ?? 0) + 32) * cells) / 4), a, t)));

/** Shapes whose second number is a hole in the middle: "C", "X" and "Q". */
const RINGS = new Set([67, 88, 81]);

/** What is left of a blow once the critical, melee and ranged resistances have kept their part. */
const past = (n: number, t: Target, o: HitWith) => (t.held ? Math.max(0, Math.floor(n * (1 - Math.min(100, o.melee ? t.held.melee : t.held.ranged) / 100)) - (o.crit ? t.held.crit : 0)) : n);

/** What a spell deals: its lines added up, or for a random spell from the weakest line to the strongest. */
export function spellHit(hits: Hit[], random: boolean, a: Attacker, t: Target, o: HitWith = {}): Range3 | null {
  if (!hits.length) return null;
  const lines = hits.map((h) => {
    const el = elementOf(h.el, a.chars);
    // Made of life: nothing of the attacker counts, the resistances of the target do.
    if (h.raw) return [h.min, h.max].map((n) => Math.max(0, Math.floor(n * (1 + (t.taken ?? 0) / 100) * (1 - Math.min(t.resistPct[el], 50) / 100) - t.resistFlat[el])));
    // In a ring, the first cells hit are its centre: they lose nothing.
    const kept = (10 - Math.min(Math.max(0, (o.away ?? 0) - (RINGS.has(h.shape) ? h.p2 : 0)), h.steps ?? 0)) / 10;
    const share = h.byMp ? (o.mp ?? 1) : 1;
    return [h.min, h.max].map((n) => Math.floor(hit((n + (o.base ?? 0)) * share, el, a, t, o) * kept));
  });
  const min = random ? Math.min(...lines.map((l) => l[0])) : lines.reduce((n, l) => n + l[0], 0);
  const max = random ? Math.max(...lines.map((l) => l[1])) : lines.reduce((n, l) => n + l[1], 0);
  const [low, high] = [past(min, t, o), past(max, t, o)];
  return { min: low, max: high, avg: Math.round((low + high) / 2) };
}

/** What one trap deals, and the push it ends with. `before`: the target's weakness and life when it went off, to play the same hit again. */
export type TrapHit = { range: Range3 | null; push: number; before: { taken: number; left: number } };
/**
 * What a chain of traps deals, one after the other: a trap that makes the target weaker counts for the next ones, and so does the life already lost.
 * `life`: share of its life the target has left before the chain, and its full life.
 */
export function trapHits(chain: Pick<Sprung, "hits" | "melee" | "away" | "crash" | "taken">[], a: Attacker, t: Target, life: { left: number; full: number }): TrapHit[] {
  const by: Attacker = { ...a, power: a.power + (a.trapPower ?? 0), damage: a.damage + (a.trapDamage ?? 0) };
  let left = life.left;
  let taken = t.taken ?? 0;
  return chain.map((s) => {
    const on = { ...t, taken };
    const before = { taken, left };
    const under = left < life.full / 2;
    const lines = s.hits.filter((h) => !h.life || (h.life === "under") === under).map((h) => {
      const kept = 1 - (h.lose * Math.min(s.away, h.times)) / 100;
      const el = elementOf(h.hit.el, by.chars);
      return [h.hit.min, h.hit.max].map((n) => Math.floor(hit(n, el, by, on, { melee: s.melee }) * kept));
    });
    const [min, max] = [0, 1].map((k) => past(lines.reduce((n, l) => n + l[k], 0), t, { melee: s.melee }));
    const range = lines.length ? { min, max, avg: Math.round((min + max) / 2) } : null;
    if (s.taken) taken += s.taken.n;
    const push = pushHit(s.crash, a, { ...t, taken });
    left -= (range?.avg ?? 0) + push;
    return { range, push, before };
  });
}
