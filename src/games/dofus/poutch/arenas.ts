import raw from "../data/arenas.json";
import { at, dist, fieldOf, flood, key, TRAINING, type Cell, type Field } from "./grid";

/**
 * Four Kolizeum arenas, read cell by cell on screenshots of the game (3.8). Three kinds of cells: where one stands, what blocks both the way and the sight
 * (`walls`), and holes, which stop the way only: they are simply not part of the field. Each arena is the same seen from either side, which tells the few
 * cells a fighter was hiding. The starts are ours, face to face. `team`: played two or three a side in the game, else in duel.
 */
export type Arena = { id: number; name: string; team: boolean; field: Field; walls: ReadonlySet<string>; me: Cell; dummy: Cell };

function read(a: (typeof raw)[number]): Arena {
  const spots = a.rows.flatMap((line, y) => [...line].flatMap((kind, x) => (kind === " " ? [] : [{ x, y, wall: kind === "#" }])));
  const top = Math.min(...spots.map((s) => s.x + s.y));
  const left = Math.min(...spots.map((s) => s.x - s.y));
  // Moved to the top left corner of the board. The two shifts need the same parity, else a cell falls between two others.
  const shift = left - Math.abs((left + top) % 2);
  const cell = (x: number, y: number): Cell => ({ x: x - (top + shift) / 2, y: y - (top - shift) / 2 });
  return {
    id: a.id, name: a.name, team: a.team, field: fieldOf(spots.filter((s) => !s.wall).map((s) => cell(s.x, s.y))),
    walls: new Set(spots.filter((s) => s.wall).map((s) => key(cell(s.x, s.y)))), me: cell(a.me[0], a.me[1]), dummy: cell(a.foe[0], a.foe[1]),
  };
}
export const ARENAS: Arena[] = raw.map(read);
/** The arena kept when the size of the teams changes, or the first one played at that size. */
export const arenaFor = (id: number | null, n: number): number | null => (id === null || ARENAS.find((a) => a.id === id)?.team === n > 1 ? id : ARENAS.find((a) => a.team === n > 1)!.id);

/**
 * Where `n` players a side start, by seat (one side, then the other, in turn). The others stand on the same half, two cells apart at least.
 */
export function startsOf(arena: Arena | null, n: number): Cell[] {
  const start = at(2, 10);
  const [me, dummy] = arena ? [arena.me, arena.dummy] : [start, { x: start.x + 6, y: start.y }];
  const out = [me, dummy];
  const around = out.map((c, side) => [...flood(c, arena?.walls ?? new Set(), 12, arena?.field ?? TRAINING).values()].filter((x) => dist(x.c, c) < dist(x.c, out[1 - side])));
  for (let i = 1; i < n; i++) for (const side of [0, 1]) out.push(around[side].find((x) => out.every((o) => dist(o, x.c) > 1))!.c);
  return out;
}
