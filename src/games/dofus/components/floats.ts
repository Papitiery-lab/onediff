/* What a cast does beside its damage, written over the heads: heals, points, states and bonuses. */
import type { Note } from "../poutch/duel";
import type { Held } from "../poutch/duel-state";
import { dist, type Cell } from "../poutch/grid";
import { tidy } from "./spell-bar";
import { NOTE_COLOR } from "./spell-effects";

type Float = { at: Cell; text: string; color?: string; row?: number };
/** Lines over one place, and in all: more would hide the board. The journal has them all. */
const [PILE, MOST] = [2, 6];
const GAIN = "#15803d";

/** `where`: the cell of a fighter now. `over`: a cell that already has a number. The same words are not said twice in one place. */
export function floatsOf(notes: Note[], gave: Pick<Held, "who" | "stat" | "value" | "turns" | "wait" | "spell" | "mark">[], say: { note: (n: Note) => string; buff: (b: { stat: Held["stat"]; value: number }) => string; where: (id: number) => Cell | undefined }, over: Cell | null = null): Float[] {
  const told = (l: Note[]) => l.map((n) => ({ at: n.at, text: say.note(n), color: NOTE_COLOR[n.kind] }));
  const said = [
    ...told(notes.filter((n) => n.kind !== "state")),
    // AP, MP and shields are notes already, and a state is told by its name.
    ...tidy(gave).filter((g) => g.wait === 0 && g.mark === undefined && !["ap", "mp", "shield"].includes(g.stat)).flatMap((g) => { const at = say.where(g.who); return at ? [{ at, text: say.buff(g), color: GAIN }] : []; }),
    // What has a number says more than the name of a state: names only take the room left.
    ...told(notes.filter((n) => n.kind === "state")),
  ];
  const out: Float[] = [];
  // Side by side on the screen: their lines would cover each other.
  const beside = (a: Cell, b: Cell) => dist(a, b) <= 1 || (dist(a, b) === 2 && a.x + a.y === b.x + b.y);
  const near = (c: Cell) => out.filter((f) => beside(f.at, c)).length + (over && beside(over, c) ? 3 : 0);
  for (const f of said) {
    if (out.length >= MOST || out.some((o) => dist(o.at, f.at) === 0 && o.text === f.text) || out.filter((o) => dist(o.at, f.at) === 0).length >= PILE) continue;
    out.push({ ...f, row: near(f.at) });
  }
  return out;
}
