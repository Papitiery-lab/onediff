import raw from "../data/arenas.json";
import { at, dist, fieldOf, flood, key, TRAINING, type Cell, type Field } from "./grid";

/**
 * The Kolizeum duel arenas, from the plan of their cells (scripts/dofus-arenas.mjs). Three kinds of cells: where one stands, what blocks both the way
 * and the sight (`walls`), and holes, which stop the way only: they are simply not part of the field.
 */
export type Arena = { id: number; name: string; field: Field; walls: ReadonlySet<string>; me: Cell; dummy: Cell };

const WIDTH = 14;

function read(a: (typeof raw)[number]): Arena {
  const spots = a.rows.flatMap((line, row) => [...line].flatMap((kind, col) => (kind === " " ? [] : [{ row, slant: 2 * col + (row % 2), wall: kind === "#" }])));
  const top = Math.min(...spots.map((s) => s.row));
  const left = Math.min(...spots.map((s) => s.slant));
  // Moved to the top left corner. The two shifts need the same parity, else a cell falls between two others.
  const shift = left - ((left + top) % 2 ? 1 : 0);
  const cell = (row: number, slant: number): Cell => ({ x: (row - top + slant - shift) / 2, y: (row - top - slant + shift) / 2 });
  const start = (i: number) => { const row = Math.floor(i / WIDTH); return cell(row, 2 * (i % WIDTH) + (row % 2)); };
  return {
    id: a.id, name: a.name, field: fieldOf(spots.filter((s) => !s.wall).map((s) => cell(s.row, s.slant))),
    walls: new Set(spots.filter((s) => s.wall).map((s) => key(cell(s.row, s.slant)))), me: start(a.blue[0]), dummy: start(a.red[0]),
  };
}
export const ARENAS: Arena[] = raw.map(read);

/**
 * Where `n` players a side start, by seat (one side, then the other, in turn). The first two are those of the game; the plans of the team arenas are not published,
 * so the others stand on the same half, two cells apart at least.
 */
export function startsOf(arena: Arena | null, n: number): Cell[] {
  const start = at(2, 10);
  const [me, dummy] = arena ? [arena.me, arena.dummy] : [start, { x: start.x + 6, y: start.y }];
  const out = [me, dummy];
  const around = out.map((c, side) => [...flood(c, arena?.walls ?? new Set(), 12, arena?.field ?? TRAINING).values()].filter((x) => dist(x.c, c) < dist(x.c, out[1 - side])));
  for (let i = 1; i < n; i++) for (const side of [0, 1]) out.push(around[side].find((x) => out.every((o) => dist(o, x.c) > 1))!.c);
  return out;
}
