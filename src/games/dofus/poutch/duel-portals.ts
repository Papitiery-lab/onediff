import { heroId, sideOf, unitsOf, type Duel, type Seat, type Unit } from "./duel-state";
import { dist, inside, same, type Cell } from "./grid";
import { rankOf } from "./script";
import type { SimSpell } from "./spells";

/**
 * The portals of an Eliotrope. From the one that is entered, one goes to the closest, then to the closest of those left, and so on: the last one is the way out.
 * What is cast into the first one comes out of the last one, in the same direction and as far beyond it.
 * TO CHECK IN GAME: the choice between two portals as close as each other (here the oldest), and a portal with somebody on it, which is closed until its cell is free.
 */
export type Portal = { n: number; at: Cell; seat: Seat; /** % more damage and heals for what goes through: once, and for each cell between the portals. */ flat: number; step: number; /** Closed until the next turn of its owner. */ off?: true };
export const MOST = 4;
/** The way through the portals of a side from one of them: the cells, and the bonus in %. Null when it leads nowhere. `mover`: who stands on the first one counts for nothing. */
export function wayFrom(d: Pick<Duel, "portals" | "players">, at: Cell, mover?: number): { out: Cell; bonus: number } | null {
  const first = d.portals?.find((p) => same(p.at, at) && !p.off);
  if (!first) return null;
  const busy = unitsOf(d as Duel).filter((u) => u.id !== mover && u.hp > 0).map((u) => u.at);
  if (busy.some((c) => same(c, at))) return null;
  const side = sideOf(first.seat);
  let left = d.portals!.filter((p) => p !== first && !p.off && sideOf(p.seat) === side && !busy.some((c) => same(c, p.at)));
  if (!left.length) return null;
  let now = first;
  let cells = 0;
  while (left.length) {
    const next = left.reduce((a, b) => (dist(now.at, b.at) < dist(now.at, a.at) ? b : a));
    cells += dist(now.at, next.at);
    left = left.filter((p) => p !== next);
    now = next;
  }
  return { out: now.at, bonus: first.flat + first.step * cells };
}
/** An enemy cannot go through on the first turn of the fight. */
export const mayPass = (d: Duel, u: Pick<Unit, "side">, at: Cell) => { const p = d.portals?.find((x) => same(x.at, at)); return !!p && (sideOf(p.seat) === u.side || d.turn > 1); };
/** Through which portal a spell goes when it is aimed at this cell: from where it is cast in truth, and at which cell. */
export function gateOf(d: Duel, u: Pick<Unit, "at" | "side">, s: SimSpell, aim: Cell): { from: Cell; aim: Cell; bonus: number } | null {
  if (!s.script || !d.portals?.length || same(u.at, aim)) return null;
  const rank = rankOf(s.id);
  if (!rank || rank.direct || rank.lines.some((l) => l.a === 1181 || l.a === 1183)) return null;
  const way = mayPass(d, u, aim) ? wayFrom(d, aim) : null;
  if (!way) return null;
  const to = { x: way.out.x + aim.x - u.at.x, y: way.out.y + aim.y - u.at.y };
  return inside(to, d.field) && !d.walls.has(`${to.x},${to.y}`) ? { from: way.out, aim: to, bonus: way.bonus } : null;
}
export const owns = (p: Portal, id: number) => heroId(p.seat) === id;
