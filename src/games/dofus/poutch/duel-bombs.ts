import type { Duel, Mate, Seat } from "./duel-state";
import { dist, inside, type Cell } from "./grid";
import { creatureOf } from "./summons";

/**
 * The bombs of a Roublard. The data say what each explosion does, but not which spell goes with which bomb: this is the only part written by hand.
 * `blast`: it goes off; `thrown`: the bomb is cast on somebody; `wall`: what is between two of them does.
 * TO CHECK IN GAME: a wall links two bombs of the same kind up to 7 cells apart, and burns each fighter once a turn.
 */
export const BOMBS: Record<number, { blast: number; thrown: number; wall: number }> = {
  3112: { blast: 13455, thrown: 13456, wall: 13458 },
  3113: { blast: 13467, thrown: 13459, wall: 13461 },
  3114: { blast: 13462, thrown: 13463, wall: 13465 },
  5161: { blast: 13504, thrown: 13503, wall: 13501 },
};
/** Poudre: it ends when its bomb goes off with the others. */
export const POWDER = 13441;
export const FAR = 7;
export type Fire = { seat: Seat; kind: number; rank: number; cells: Cell[] };

const linked = (a: Mate, b: Mate) => a.creature.id === b.creature.id && (a.at.x === b.at.x || a.at.y === b.at.y) && dist(a.at, b.at) <= FAR;
/** The walls between the bombs on the board. */
export function firesOf(d: Pick<Duel, "players" | "field" | "walls">): Fire[] {
  return d.players.flatMap((t, seat): Fire[] => {
    const bombs = t.hp > 0 ? t.mates.filter((m) => m.hp > 0 && BOMBS[m.creature.id]) : [];
    return bombs.flatMap((a, i) => bombs.slice(i + 1).flatMap((b): Fire[] => {
      const n = dist(a.at, b.at);
      if (n < 2 || !linked(a, b)) return [];
      const [dx, dy] = [Math.sign(b.at.x - a.at.x), Math.sign(b.at.y - a.at.y)];
      const cells = Array.from({ length: n - 1 }, (_, k) => ({ x: a.at.x + dx * (k + 1), y: a.at.y + dy * (k + 1) })).filter((c) => inside(c, d.field) && !d.walls.has(`${c.x},${c.y}`));
      return cells.length ? [{ seat, kind: a.creature.id, rank: a.creature.rank, cells }] : [];
    }));
  });
}
/** All the bombs that go off with these: two cells around, or linked by a wall. */
export function chained(bombs: Mate[], first: Mate[]): Mate[] {
  const out = [...first];
  for (const a of out) for (const b of bombs) if (!out.includes(b) && (dist(a.at, b.at) <= 2 || linked(a, b))) out.push(b);
  return out;
}
/** Is it a bomb? */
export const isBomb = (id: number) => id in BOMBS || !!creatureOf(id, 3)?.bomb;
