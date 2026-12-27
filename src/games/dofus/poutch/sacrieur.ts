import type { Element } from "./damage";
import type { RangeRule } from "./grid";

export type SpellId = "hemorragie" | "assaut" | "desolation" | "supplice" | "stase" | "absorption" | (typeof NOT_SIMULATED)[number];

export type PoutchSpell = {
  id: SpellId;
  /** Message key suffix (Dofus.poutchSpell_<id>) */
  ap: number;
  range: RangeRule;
  el: Element;
  min: number;
  max: number;
  perTurn: number | null;
  /** swap positions with the target */
  swap?: boolean;
  /** movement points taken from the target */
  mpDrain?: number;
};

/** Sacrieur spells simulated so far (top rank, read from DofusDB). `perTurn` is the limit on ONE target (2 for all six), the Poutch being the only one. */
export const SACRIEUR: PoutchSpell[] = [
  { id: "hemorragie", ap: 3, range: { min: 1, max: 1 }, el: "air", min: 22, max: 26, perTurn: 2 },
  { id: "assaut", ap: 2, range: { min: 1, max: 2 }, el: "air", min: 14, max: 17, perTurn: 2, swap: true },
  { id: "desolation", ap: 4, range: { min: 1, max: 4, line: true }, el: "air", min: 26, max: 30, perTurn: 2, mpDrain: 3 },
  { id: "supplice", ap: 3, range: { min: 1, max: 1 }, el: "earth", min: 22, max: 26, perTurn: 2 },
  { id: "stase", ap: 3, range: { min: 1, max: 5, sight: false }, el: "water", min: 20, max: 24, perTurn: 2 },
  { id: "absorption", ap: 3, range: { min: 1, max: 6 }, el: "fire", min: 20, max: 24, perTurn: 2 },
];

/** Spells that depend on life, states, summons or allies: listed, never simulated, never given a fake number. */
export const NOT_SIMULATED = ["transfusion", "punition", "libation", "mutilation", "berserk", "couronne", "epee", "sacrifice"] as const;
