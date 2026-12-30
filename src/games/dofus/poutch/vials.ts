/* The vials of an Eniripsa (Mot Alchimique): what each of them holds. */
import type { Element } from "./damage";
import type { Duel, Unit } from "./duel-state";

const VIAL = 7371;
/** The state of a full vial, for each element, and the characteristic it gives to the ally who strikes it. */
const HOLDS: Record<number, Element> = { 4171: "earth", 4172: "fire", 4173: "water", 4174: "air" };

/** What a full vial does for the one who takes it. */
export const isGift = (spell: number) => spell >= 25803 && spell <= 25806;
export const isVial = (creature: number) => creature === VIAL;
/** What this vial holds: an element, nothing yet, or null when it is no vial. */
export function vialOf(active: Duel["active"], u: { id: number; creature?: number | null }): Element | "empty" | null {
  if (!isVial(u.creature ?? 0)) return null;
  const a = active.find((x) => x.who === u.id && x.stat === "mark" && HOLDS[x.mark!]);
  return a ? HOLDS[a.mark!] : "empty";
}
export const vialIn = (d: Duel, u: Unit) => vialOf(d.active, { id: u.id, creature: u.mate?.creature.id });
/** The icon over a full vial: the characteristic it gives. */
export const heldIcon = (d: Duel, u: Unit): string[] => { const e = vialIn(d, u); return e && e !== "empty" ? [({ earth: "str", fire: "int", water: "cha", air: "agi", neutral: "str" } as const)[e]] : []; };
/** The colour of a full vial: that of its element. */
export const glowOf = (d: Duel, u: Unit | undefined): string | undefined => { const e = u && vialIn(d, u); return e && e !== "empty" ? { earth: "#b5722f", fire: "#ff5a1f", water: "#1fa3ff", air: "#35c94f", neutral: "#b5722f" }[e] : undefined; };
