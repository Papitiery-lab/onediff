import type { JSX } from "react";
import { DOFUS_OWN_DRAWINGS } from "@/core/site/features";
import { ALLIES } from "./art/allies";
import { OBJECTS } from "./art/objects";
import { OSAMODAS } from "./art/osamodas";
import { SADIDA } from "./art/sadida";
import { TRAPS, TrapFigure, type TrapArt } from "./art/traps";

/* The summons and the traps of the Poutch, drawn by 1DIFF (not Ankama's pictures), one drawing per creature of the game data. */
const FIGURES = { ...OSAMODAS, ...OBJECTS, ...ALLIES };

/** Our drawing of a creature (by its id in the game data), or null when it has none: the board then keeps the icon of its spell. */
export const isDrawn = (id: number) => id in FIGURES || id in SADIDA;
/** Only when the drawings are switched on (DOFUS_OWN_DRAWINGS): else the board keeps what it showed before. */
export const hasCreatureArt = (id: number) => DOFUS_OWN_DRAWINGS && isDrawn(id);
/** `leaf`: for a tree, in leaf (else a sapling). */
export function CreatureFigure({ id, leaf = true }: { id: number; leaf?: boolean }): JSX.Element | null {
  const sadida = SADIDA[id];
  if (sadida) return sadida({ leaf });
  const Art = FIGURES[id];
  return Art ? <Art /> : null;
}
export type { TrapArt };
export { TrapFigure };
/** The drawing of a trap, whatever the switch says (for tests). */
export const trapDrawn = (spell: number): TrapArt | null => TRAPS[spell] ?? null;
export const trapArtOf = (spell: number): TrapArt | null => (DOFUS_OWN_DRAWINGS ? trapDrawn(spell) : null);
