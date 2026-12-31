/* What a push is worth: how hard it throws somebody against what stands behind, seen from a cell. For the computer, which looks for these cells (brain.ts). */
import { pushHit, type Attacker, type Target } from "./damage";
import { inside, inZone, key, type Cell, type Field } from "./grid";
import { heading, slide } from "./moves";
import type { SimSpell } from "./spells";

/** The most cells this spell pushes an enemy. */
export const thrustOf = (s: SimSpell) => s.moves.reduce((n, m) => (m.kind === "push" && m.enemy ? Math.max(n, m.cells) : n), 0);
/** The pushes of a spell that reach an enemy. */
export const shovesOf = (s: SimSpell) => s.moves.filter((m) => m.kind === "push" && m.enemy);
/** How far around its caster a spell cast on oneself pushes. */
const around = (s: SimSpell) => s.moves.reduce((n, m) => (m.kind === "push" && m.enemy ? Math.max(n, m.p1) : n), 0);
/** The range of a push: that of the spell, or its zone when it is cast on oneself. */
export const reachOf = (s: SimSpell, range: number) => (thrustOf(s) && !range ? around(s) : range);
/** Against a wall one cell away, nobody knowing where the walls are: what a push is worth on average. */
const OFTEN = 0.4;
export const hopedPush = (s: SimSpell, atk: Attacker, res: Target) => pushHit(thrustOf(s), atk, res) * OFTEN;

/** The board as a push sees it: `busy` = the cells where somebody stands. */
export type Ground = { walls: ReadonlySet<string>; field: Field; busy: ReadonlySet<string> };
/** The cells a target loses against an obstacle when this spell is cast from there: the sum of all its pushes. 0 when it does not reach it. */
export function crashFrom(g: Ground, from: Cell, to: Cell, s: SimSpell): number {
  const self = s.range.max === 0;
  let n = 0;
  for (const m of s.moves) {
    // Aimed at somebody, some spells only push those around (Souffle).
    if (m.kind !== "push" || !m.enemy || !inZone(m.shape, m.p1, m.p2, from, self ? from : to, to)) continue;
    const dir = heading(from, to);
    if (dir) n += slide(to, dir, m.cells, (c) => !inside(c, g.field) || g.walls.has(key(c)) || g.busy.has(key(c)), () => false).left;
  }
  return n;
}
