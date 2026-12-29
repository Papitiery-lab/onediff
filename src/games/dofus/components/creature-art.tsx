import type { JSX } from "react";
import { ALLIES } from "./art/allies";
import { OBJECTS } from "./art/objects";
import { OSAMODAS } from "./art/osamodas";
import { SADIDA } from "./art/sadida";
import { TRAPS, TrapFigure, type TrapArt } from "./art/traps";

/* The summons and the traps of the Poutch, drawn by 1DIFF (not Ankama's pictures), one drawing per creature of the game data. */
const FIGURES = { ...OSAMODAS, ...OBJECTS, ...ALLIES };

/** Our drawing of a creature (by its id in the game data), or null when it has none: the board then keeps the icon of its spell. */
export const hasCreatureArt = (id: number) => id in FIGURES || id in SADIDA;
/** `leaf`: for a tree, in leaf (else a sapling). */
export function CreatureFigure({ id, leaf = true }: { id: number; leaf?: boolean }): JSX.Element | null {
  const sadida = SADIDA[id];
  if (sadida) return sadida({ leaf });
  const Art = FIGURES[id];
  return Art ? <Art /> : null;
}
export type { TrapArt };
export { TrapFigure };
export const trapArtOf = (spell: number): TrapArt | null => TRAPS[spell] ?? null;
