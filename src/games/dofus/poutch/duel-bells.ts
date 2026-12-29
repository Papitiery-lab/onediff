import { sideOf, unitsOf, type Duel, type Held, type Seat } from "./duel-state";
import { dist, inside, key, same, type Cell } from "./grid";
import { AURA, COUNTER, HUSH } from "./script";

/**
 * The Bellaura of a Bellaphone: a zone around whoever bears it, whose size is a counter of its own (1 to 3 cells, 4 = the whole board).
 * Each one is a held line of the data (an aura and its size on its bearer); this file says who stands in it.
 */
/** What an aura casts on who comes in, and on who goes out. `late`: those already there when it starts feel nothing. */
export const AURAS: Record<number, { in?: [number, number]; out?: [number, number]; late?: true }> = {
  11: { in: [33270, 1] }, 12: { in: [33271, 1] }, 13: { in: [33275, 1] }, 14: { in: [33272, 1] }, 15: { in: [33274, 1] }, 16: { in: [33273, 1] },
  32: { in: [33254, 2] }, 33: { out: [33256, 2] }, 34: { in: [33258, 1], late: true },
};
/** The six Bellauras; the others are spells laid over them. */
export const isBell = (id: number) => id >= 11 && id <= 16;
/** How many allies, enemies, and both stand in it. */
export const CROWD = { friends: 33277, foes: 33278, all: 33284 };

export type Bell = { id: number; seat: Seat; who: number; at: Cell; /** 1 to 4. */ size: number; /** The spell that gave it. */ spell: number };
const bells = (a: Held, what: number) => a.stat === "tune" && a.wait === 0 && a.tune!.a === what;
/** The auras in play. */
export function bellsOf(d: Pick<Duel, "active" | "players">): Bell[] {
  const on = d.active.filter((a) => bells(a, AURA));
  if (!on.length) return [];
  const off = d.active.filter((a) => bells(a, HUSH));
  const all = unitsOf(d as Duel);
  return on.flatMap((a) => {
    const u = all.find((x) => x.id === a.who);
    return !u || off.some((o) => o.who === a.who && o.tune!.n === a.tune!.n) ? [] : [{ id: a.tune!.n, seat: a.seat, who: a.who, at: u.at, size: a.value, spell: a.spell }];
  });
}
export const holds = (b: Bell, c: Cell) => b.size >= 4 || dist(b.at, c) <= b.size;
/** The value of a counter of someone. */
export const countOf = (d: Pick<Duel, "active">, who: number, id: number) => d.active.find((a) => a.who === who && a.of === id && bells(a, COUNTER))?.tune!.n ?? 0;
/** The counter moved, within its bounds; null when nothing changed. */
export function counted(d: Duel, who: number, id: number, to: (n: number, start: number, max: number) => number): Duel | null {
  const c = d.active.find((a) => a.who === who && a.of === id && bells(a, COUNTER));
  if (!c) return null;
  const [min, max] = c.tune!.span ?? [0, 0];
  const n = Math.max(min, Math.min(max || Infinity, to(c.tune!.n, c.value, max)));
  return n === c.tune!.n ? null : { ...d, active: d.active.map((a) => (a === c ? { ...a, tune: { ...a.tune!, n } } : a)) };
}
export const insideOf = (d: Duel, seat: Seat, id: number) => { const list = bellsOf(d).filter((b) => b.seat === seat && b.id === id); return unitsOf(d).filter((x) => x.hp > 0 && list.some((b) => holds(b, x.at))).map((x) => x.id); };
export const crowdIn = (d: Duel, seat: Seat) => {
  const list = bellsOf(d).filter((b) => b.seat === seat && isBell(b.id));
  const there = unitsOf(d).filter((x) => x.hp > 0 && list.some((b) => holds(b, x.at)));
  const friends = there.filter((x) => x.side === sideOf(seat)).length;
  return { friends, foes: there.length - friends, all: there.length };
};
/** The first free cell around a centre, the nearest first, clockwise from the top. TO CHECK in the game: where it starts. */
export function firstFree(cells: Iterable<Cell>, centre: Cell, free: (c: Cell) => boolean): Cell | null {
  const turn = (c: Cell) => { const a = Math.atan2(c.x - centre.x, -(c.y - centre.y)); return a < 0 ? a + 2 * Math.PI : a; };
  return [...cells].filter((c) => free(c)).sort((a, b) => dist(a, centre) - dist(b, centre) || turn(a) - turn(b))[0] ?? null;
}
/** Where someone who follows another one ends: as near as the way lets it. */
export function followed(d: Duel, from: Cell, to: Cell, free: (c: Cell) => boolean): Cell {
  const seen = new Set([key(from)]);
  let best = from;
  let edge = [from];
  while (edge.length) {
    const next: Cell[] = [];
    for (const c of edge) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const o = { x: c.x + x, y: c.y + y };
      if (seen.has(key(o)) || same(o, to) || !inside(o, d.field) || !free(o)) continue;
      seen.add(key(o));
      next.push(o);
      if (dist(o, to) < dist(best, to)) best = o;
    }
    if (dist(best, to) <= 1) break;
    edge = next;
  }
  return best;
}
