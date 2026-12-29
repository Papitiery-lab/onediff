import { dist, type Cell } from "./grid";
import type { SimSpell } from "./spells";

/**
 * The Lance of the Forgelance. It is in the hand of its owner, or on the ground, where it is a creature: a spell lays it, another calls it back. Standing right beside it is as good as holding
 * it: the next spell that needs it picks it up on the way ("Reprise de Volée"). Read in the game data (conditions and masks of each spell, scripts/dofus-spell-decode.mjs).
 * TO CHECK IN THE GAME: the guard of an armed Forgelance (15 % less damage), which the data gives without saying when the fight gives it.
 */
export const LANCE = 7139;
export const PARADE = 23386;
export const POINCON = 23401;
export const ECLIPSE = 23834;
export const HOLMGANG = 23846;
/** What Éclipse casts at the next turn: a disc on the aimed cell, or a crescent when its caster stands there. */
export const DISC = 23836;
export const CRESCENT = 23837;
export const ETENDARD = 24391;
export const GUARD = 24390;
/** % less damage: armed, unless Parade or Holmgang takes its place; and for the friends around the Lance on the ground. */
export const GUARD_LESS = 15;
export const BANNER_LESS = 10;
/** Aimed at the Lance from anywhere. */
const ANYWHERE = 63;

/** hand: held. beside: on the ground, one step away. ground: farther. away: neither, while Éclipse is under way. */
export type Grip = "hand" | "beside" | "ground" | "away";
/** `at`: where its owner stands. */
export const gripOf = (lance: Cell | null, at: Cell, away = false): Grip => (away ? "away" : !lance ? "hand" : Math.max(Math.abs(lance.x - at.x), Math.abs(lance.y - at.y)) <= 1 ? "beside" : "ground");

export type LanceWhy = "lanceHand" | "lanceGround" | "lanceAim" | "eclipse";
/** Why the place of the Lance forbids this spell, whatever the cell. */
export function lanceStops(s: Pick<SimSpell, "lance">, grip: Grip | null): LanceWhy | null {
  if (!s.lance || !grip) return null;
  if (grip === "away" && (s.lance.ban || s.lance.use === "hand")) return "eclipse";
  if (s.lance.use === "hand" && grip === "ground") return "lanceHand";
  if (s.lance.use === "ground" && grip === "hand") return "lanceGround";
  return null;
}
/** Does this cast only work on the Lance itself? */
export const onLanceOnly = (s: Pick<SimSpell, "lance">, grip: Grip | null) => !!s.lance && !!grip && ((s.lance.use === "ground" && grip !== "hand") || ((s.lance.use === "either" || s.lance.use === "fetch") && grip === "ground"));
/** The spell as it can be cast now: its range changes with the place of the Lance. */
export function asGripped(s: SimSpell, grip: Grip | null): SimSpell {
  if (!s.lance || !grip) return s;
  const { use, blind } = s.lance;
  if (use === "home") return grip === "hand" || grip === "away" ? { ...s, range: { ...s.range, min: 0, max: 0 }, rangeBoost: false } : s;
  if (grip !== "ground") return s;
  if (use === "either") return { ...s, range: { min: 1, max: ANYWHERE, line: false, sight: blind ? false : s.range.sight }, rangeBoost: false };
  // Taken back from where it lies: nothing hides it.
  if (use === "fetch") return { ...s, range: { ...s.range, sight: false }, freeCell: false };
  return s;
}
/** Is the Lance picked up, or called back, before the spell goes off? */
export const calledFirst = (s: Pick<SimSpell, "lance">, grip: Grip | null) => !!s.lance && (((s.lance.use === "hand" || s.lance.use === "either" || s.lance.use === "fetch") && grip === "beside") || (s.lance.back === "always" && s.lance.use !== "home" && (grip === "beside" || grip === "ground")));
/** Is it called back once the spell is done, aimed at this cell? */
export const calledAfter = (s: Pick<SimSpell, "lance">, grip: Grip | null, lance: Cell | null, aim: Cell) => !!s.lance && !!lance && (grip === "ground" || grip === "beside") && (s.lance.use === "home" || (s.lance.back === "aimed" && dist(lance, aim) === 0));
/** What a spell does with the Lance, to tell it on its icon: lays it, calls it back, or goes off from it. */
export type Deed = "lays" | "back" | "from";
export function deedsOf(s: SimSpell): Deed[] {
  if (!s.lance) return [];
  const { use, back } = s.lance;
  return [...(s.summon?.rows.some((r) => r.id === LANCE) ? ["lays" as const] : []), ...(use === "either" || use === "ground" || use === "home" ? ["from" as const] : []), ...(back ? ["back" as const] : [])];
}
/** Flat damage less for each blow, from its value at level 1: the rule of the old armours of the game, x11 at level 200. TO CHECK IN THE GAME. */
export const armorOf = (n: number, level: number) => Math.floor(n * (1 + level / 20));
