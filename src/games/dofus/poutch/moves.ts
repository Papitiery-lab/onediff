import type { Move } from "../spell-damage";
import { aligned, dist, inside, inZone, key, same, type Cell } from "./grid";

/**
 * Movements on the Poutch: who goes where when a spell pushes, pulls, jumps or swaps. Pure, our own code.
 * PROVISIONAL, to check in the game: a diagonal push covers half the cells (rounded up), and a slanted one follows the nearest of the 8 directions.
 */
export type Places = {
  me: Cell; dummy: Cell; walls: ReadonlySet<string>;
  /** Where each stood before its last move (spells that send back). */
  meBefore: Cell | null; dummyBefore: Cell | null;
  /** The caster carries the dummy: both are on the caster's cell. */
  carried: boolean;
};
/** `crash`: cells the dummy could not cover because something stopped its push. `went`: cells it covered. */
export type Moved = Places & { crash: number; went: number };

const step = (c: Cell, [dx, dy]: [number, number], n = 1): Cell => ({ x: c.x + dx * n, y: c.y + dy * n });

/** Direction from one cell to another among the 8 of the board, or null when they are the same. */
export function heading(from: Cell, to: Cell): [number, number] | null {
  if (same(from, to)) return null;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const [ax, ay] = [Math.abs(dx), Math.abs(dy)];
  // tan(22.5°): closer to a straight line than to a diagonal.
  const straight = Math.min(ax, ay) < Math.max(ax, ay) * 0.4142;
  return [straight && ax < ay ? 0 : Math.sign(dx), straight && ay < ax ? 0 : Math.sign(dy)];
}

/** Slides from a cell in a direction, until something stops it. With `toward`, stops as soon as it gets no closer. */
function slide(from: Cell, dir: [number, number], cells: number, busy: (c: Cell) => boolean, toward?: Cell): { at: Cell; left: number } {
  const slant = dir[0] !== 0 && dir[1] !== 0;
  let left = slant ? Math.ceil(cells / 2) : cells;
  let at = from;
  while (left > 0) {
    const next = step(at, dir);
    if (toward && dist(next, toward) >= dist(at, toward)) break;
    // A diagonal step needs its two sides free: nobody slips between two obstacles.
    if (busy(next) || (slant && (busy({ x: next.x, y: at.y }) || busy({ x: at.x, y: next.y })))) break;
    at = next;
    left--;
  }
  return { at, left };
}

const mirror = (c: Cell, center: Cell): Cell => ({ x: 2 * center.x - c.x, y: 2 * center.y - c.y });

/** Plays the movements of a spell cast on `aim`. Who is in the zone is settled when the spell is cast. */
export function play(moves: Move[], start: Places, aim: Cell): Moved {
  const { walls } = start;
  let { me, dummy, meBefore, dummyBefore, carried } = start;
  let crash = 0;
  let went = 0;
  const wall = (c: Cell) => !inside(c) || walls.has(key(c));
  const free = (c: Cell) => !wall(c) && !same(c, me) && !same(c, dummy);
  const goMe = (to: Cell) => { if (same(to, me)) return; meBefore = me; me = to; if (carried) dummy = to; };
  const goDummy = (to: Cell) => { if (same(to, dummy)) return; dummyBefore = dummy; dummy = to; };
  const near = dist(start.me, start.dummy) <= 1;
  for (const m of moves) {
    if (m.when && (m.when === "near") !== near) continue;
    const zone = (c: Cell) => inZone(m.shape, m.p1, m.p2, start.me, aim, c);
    const onDummy = m.enemy && !start.carried && zone(start.dummy);
    const onMe = m.caster === "always" || (m.caster === "zone" && zone(start.me));
    switch (m.kind) {
      case "push":
      case "slide":
      case "pull": {
        const pull = m.kind === "pull";
        // From the centre of the zone, or from the caster for whoever stands on it.
        const move = (who: Cell, other: Cell) => {
          const from = m.fromCaster || same(who, aim) ? start.me : aim;
          const dir = pull ? heading(who, from) : heading(from, who);
          return dir && slide(who, dir, m.cells, (c) => wall(c) || same(c, other), pull ? from : undefined);
        };
        if (onDummy) {
          const r = move(dummy, me);
          if (r) {
            went += dist(dummy, r.at);
            goDummy(r.at);
            if (m.kind === "push") crash += r.left;
          }
        }
        if (onMe && !same(start.me, aim)) {
          const r = move(me, dummy);
          if (r) goMe(r.at);
        }
        break;
      }
      case "pushTo": {
        // Peur: the fighter beside the caster goes to the aimed cell.
        const dir = heading(me, dummy);
        if (m.enemy && !carried && dir && dist(me, dummy) === 1 && aligned(me, aim) && same(aim, step(me, dir, dist(me, aim)))) {
          const r = slide(dummy, dir, dist(dummy, aim), wall);
          went += dist(dummy, r.at);
          goDummy(r.at);
        }
        break;
      }
      case "advance":
      case "recoil": {
        const dir = onDummy && (m.kind === "advance" ? heading(me, dummy) : heading(dummy, me));
        if (dir) goMe(slide(me, dir, m.cells, (c) => wall(c) || same(c, dummy), m.kind === "advance" ? dummy : undefined).at);
        break;
      }
      case "jump": {
        if (free(aim)) goMe(aim);
        else if (m.shape === 108 && !same(aim, me)) {
          // "The first free cell between the target and the caster".
          const dir = heading(aim, me);
          for (let c = dir && step(aim, dir); dir && c && inside(c) && !same(c, me); c = step(c, dir)) if (free(c)) { goMe(c); break; }
        }
        break;
      }
      case "swap":
        if (onDummy) { const [a, b] = [me, dummy]; meBefore = a; dummyBefore = b; me = b; dummy = a; }
        break;
      case "mirror": {
        const to = mirror(me, dummy);
        if (zone(start.dummy) && !carried && free(to)) goMe(to);
        break;
      }
      case "mirrorTarget": {
        const to = mirror(dummy, me);
        if (onDummy && free(to)) goDummy(to);
        break;
      }
      case "mirrorCenter": {
        if (onDummy && free(mirror(dummy, aim))) goDummy(mirror(dummy, aim));
        if (onMe && free(mirror(me, aim))) goMe(mirror(me, aim));
        break;
      }
      case "back": {
        if (onDummy && dummyBefore && free(dummyBefore)) goDummy(dummyBefore);
        if (onMe && meBefore && free(meBefore)) goMe(meBefore);
        break;
      }
      case "carry":
        if (onDummy && !carried) { carried = true; dummyBefore = dummy; dummy = me; }
        break;
      case "throw":
        if (start.carried && carried && !wall(aim) && !same(aim, me)) { carried = false; dummy = aim; }
        break;
    }
  }
  return { me, dummy, walls, meBefore, dummyBefore, carried, crash, went };
}
