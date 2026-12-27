import type { Move, TrapEffect, TrapKind } from "../spell-damage";
import { aligned, dist, inside, inZone, key, same, type Cell } from "./grid";

/**
 * Movements on the Poutch: who goes where when a spell pushes, pulls, jumps or swaps. Pure, our own code.
 * PROVISIONAL, to check in the game: a diagonal push covers half the cells (rounded up), and a slanted one follows the nearest of the 8 directions.
 *
 * Traps follow the rules told by papycha.fr/les-reseaux-de-sram (updated in August 2026): walking, being moved or teleported onto one sets it off, swapping places
 * does not; it stops the movement under way; several on one cell go off in the order they were laid; a trap met meanwhile goes first.
 */
/** A trap on the board. `n`: its rank, in the order they were laid. */
export type Laid = { n: number; spell: number; at: Cell; kind: TrapKind };
/** A trap that went off. `hits`: its lines that reach the dummy, and how far it stood from the centre. The rest reads as for a spell. */
export type Sprung = {
  trap: Laid; by: "me" | "dummy"; melee: boolean; away: number;
  hits: Extract<TrapEffect, { do: "hit" }>[]; mp: number; taken: { n: number; turns: number } | null;
  went: number; meWent: number; crash: number;
};
export type Places = {
  me: Cell; dummy: Cell; walls: ReadonlySet<string>;
  /** Where each stood before its last move (spells that send back). */
  meBefore: Cell | null; dummyBefore: Cell | null;
  /** The caster carries the dummy: both are on the caster's cell. */
  carried: boolean;
  traps?: Laid[];
};
/** `crash`: cells the dummy could not cover because something stopped its push. `went`: cells it covered. */
/** `sprung`: the traps set off, in the order they went off. */
export type Moved = Places & { traps: Laid[]; crash: number; went: number; sprung: Sprung[] };
/** Is this cell one of those that set the trap off? */
export const covers = (t: Pick<Laid, "at" | "kind">, c: Cell) => inZone(t.kind.zone.shape, t.kind.zone.p1, t.kind.zone.p2, t.at, t.at, c);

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
function slide(from: Cell, dir: [number, number], cells: number, busy: (c: Cell) => boolean, trapped: (c: Cell) => boolean, toward?: Cell): { at: Cell; left: number } {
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
    // A trap ends the movement: the cells left are lost, they hit nothing.
    if (trapped(at)) return { at, left: 0 };
  }
  return { at, left };
}

const mirror = (c: Cell, center: Cell): Cell => ({ x: 2 * center.x - c.x, y: 2 * center.y - c.y });

type Who = "me" | "dummy";

/** The board while things move. Every movement goes through here, so that no trap is missed. */
function board(start: Places) {
  const { walls } = start;
  const s = { me: start.me, dummy: start.dummy, meBefore: start.meBefore, dummyBefore: start.dummyBefore, carried: start.carried, traps: start.traps ?? [], sprung: [] as Sprung[] };
  const wall = (c: Cell) => !inside(c) || walls.has(key(c));
  const free = (c: Cell) => !wall(c) && !same(c, s.me) && !same(c, s.dummy);
  const trapped = (c: Cell) => s.traps.some((t) => covers(t, c));

  /** Someone stepped on their cell: its traps go off, in the order they were laid. Each leaves the board first, so none goes off twice. */
  const stepped = (who: Who) => {
    const on = s.traps.filter((t) => covers(t, s[who])).sort((a, b) => a.n - b.n);
    s.traps = s.traps.filter((t) => !on.includes(t));
    for (const t of on) spring(t, who);
  };
  const goMe = (to: Cell) => {
    if (same(to, s.me)) return;
    s.meBefore = s.me;
    s.me = to;
    if (s.carried) s.dummy = to;
    stepped("me");
  };
  const goDummy = (to: Cell) => {
    if (same(to, s.dummy)) return;
    s.dummyBefore = s.dummy;
    s.dummy = to;
    stepped("dummy");
  };
  const swap = () => {
    [s.meBefore, s.dummyBefore] = [s.me, s.dummy];
    [s.me, s.dummy] = [s.dummy, s.me];
  };
  /** Pushes or pulls one of the two, away from a cell or to it. Returns the cells covered, and those lost against an obstacle. */
  const shove = (who: Who, m: Pick<Move, "kind" | "cells">, from: Cell) => {
    const pull = m.kind === "pull";
    const was = s[who];
    const other = s[who === "me" ? "dummy" : "me"];
    const dir = pull ? heading(was, from) : heading(from, was);
    if (!dir) return { went: 0, crash: 0 };
    const r = slide(was, dir, m.cells, (c) => wall(c) || same(c, other), trapped, pull ? from : undefined);
    if (who === "me") goMe(r.at);
    else goDummy(r.at);
    return { went: dist(was, r.at), crash: m.kind === "push" ? r.left : 0 };
  };
  /** Who a trap reaches is settled when it goes off. The dummy on the caster's shoulders is out of reach. */
  function spring(t: Laid, by: Who) {
    const then = { me: s.me, dummy: s.dummy };
    const held = s.carried;
    const zone = (z: { shape: number; p1: number; p2: number }, c: Cell) => inZone(z.shape, z.p1, z.p2, t.at, t.at, c);
    const out: Sprung = { trap: t, by, melee: dist(s.me, s.dummy) <= 1, away: dist(t.at, s.dummy), hits: [], mp: 0, taken: null, went: 0, meWent: 0, crash: 0 };
    s.sprung.push(out);
    for (const e of t.kind.effects) {
      if (e.do !== "move") {
        if (held || !zone(e.do === "hit" ? e.hit : e.zone, then.dummy)) continue;
        if (e.do === "hit") out.hits.push(e);
        else if (e.do === "mp") out.mp += e.n;
        else out.taken = { n: e.n, turns: e.turns };
        continue;
      }
      const m = e.move;
      for (const who of ["dummy", "me"] as const) {
        if (!zone(m, then[who]) || (who === "dummy" ? held : !m.caster)) continue;
        const r = m.kind === "mirrorCenter" ? turn(who, t.at) : shove(who, m, t.at);
        if (who === "me") out.meWent += r.went;
        else { out.went += r.went; out.crash += r.crash; }
      }
    }
  }
  /** Teleports to the other side of a cell, when it is free. */
  const turn = (who: Who, center: Cell) => {
    const was = s[who];
    const to = mirror(was, center);
    if (!free(to)) return { went: 0, crash: 0 };
    if (who === "me") goMe(to);
    else goDummy(to);
    return { went: dist(was, to), crash: 0 };
  };
  return { s, wall, free, trapped, goMe, goDummy, swap, shove, turn };
}

/** Plays the movements of a spell cast on `aim`. Who is in the zone is settled when the spell is cast. */
export function play(moves: Move[], start: Places, aim: Cell): Moved {
  const b = board(start);
  const { s, wall, free } = b;
  let crash = 0;
  let went = 0;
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
        // From the centre of the zone, or from the caster for whoever stands on it.
        const from = (who: Cell) => (m.fromCaster || same(who, aim) ? start.me : aim);
        if (onDummy) {
          const r = b.shove("dummy", m, from(s.dummy));
          went += r.went;
          crash += r.crash;
        }
        if (onMe && !same(start.me, aim)) b.shove("me", m, from(s.me));
        break;
      }
      case "pushTo": {
        // Peur: the fighter beside the caster goes to the aimed cell.
        const dir = heading(s.me, s.dummy);
        if (m.enemy && !s.carried && dir && dist(s.me, s.dummy) === 1 && aligned(s.me, aim) && same(aim, step(s.me, dir, dist(s.me, aim)))) went += b.shove("dummy", { kind: "slide", cells: dist(s.dummy, aim) }, s.me).went;
        break;
      }
      case "advance":
      case "recoil": {
        const dir = onDummy && (m.kind === "advance" ? heading(s.me, s.dummy) : heading(s.dummy, s.me));
        if (dir) b.goMe(slide(s.me, dir, m.cells, (c) => wall(c) || same(c, s.dummy), b.trapped, m.kind === "advance" ? s.dummy : undefined).at);
        break;
      }
      case "jump": {
        if (free(aim)) b.goMe(aim);
        else if (m.shape === 108 && !same(aim, s.me)) {
          // "The first free cell between the target and the caster".
          const dir = heading(aim, s.me);
          for (let c = dir && step(aim, dir); dir && c && inside(c) && !same(c, s.me); c = step(c, dir)) if (free(c)) { b.goMe(c); break; }
        }
        break;
      }
      case "swap":
        if (onDummy) b.swap();
        break;
      case "mirror":
        if (zone(start.dummy) && !s.carried) b.turn("me", s.dummy);
        break;
      case "mirrorTarget":
        if (onDummy) b.turn("dummy", s.me);
        break;
      case "mirrorCenter":
        if (onDummy) b.turn("dummy", aim);
        if (onMe) b.turn("me", aim);
        break;
      case "back": {
        if (onDummy && s.dummyBefore && free(s.dummyBefore)) b.goDummy(s.dummyBefore);
        if (onMe && s.meBefore && free(s.meBefore)) b.goMe(s.meBefore);
        break;
      }
      case "carry":
        if (onDummy && !s.carried) { s.carried = true; s.dummyBefore = s.dummy; s.dummy = s.me; }
        break;
      case "throw":
        // The dummy leaves the caster's cell, so its "previous place" stays the one it was carried from.
        if (start.carried && s.carried && !wall(aim) && !same(aim, s.me)) { const was = s.dummyBefore; s.carried = false; b.goDummy(aim); if (!s.sprung.length) s.dummyBefore = was; }
        break;
    }
  }
  return { ...s, walls: start.walls, crash, went };
}

/** One of the two steps onto a cell (on foot, or placed there by hand): the traps of that cell go off. */
export function stepTo(who: Who, to: Cell, start: Places): Moved {
  const b = board(start);
  if (who === "me") b.goMe(to);
  else b.goDummy(to);
  return { ...b.s, walls: start.walls, crash: 0, went: 0 };
}
