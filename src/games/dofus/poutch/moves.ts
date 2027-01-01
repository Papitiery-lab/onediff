import type { Move, State, TrapEffect, TrapKind } from "../spell-damage";
import { aligned, dist, inside, inZone, key, same, type Cell, type Field } from "./grid";

/**
 * Movements on the Poutch: who goes where when a spell pushes, pulls, jumps or swaps. Pure, our own code.
 * PROVISIONAL, to check in the game: a diagonal push covers half the cells (rounded up), and a slanted one follows the nearest of the 8 directions.
 *
 * Traps follow the rules told by papycha.fr/les-reseaux-de-sram (updated in August 2026): walking, being moved or teleported onto one sets it off, swapping places
 * does not; it stops the movement under way; several on one cell go off in the order they were laid; a trap met meanwhile goes first.
 */
/** A trap on the board. `n`: its rank, in the order they were laid. */
export type Laid = { n: number; spell: number; at: Cell; kind: TrapKind; /** The spell it casts, played line by line. */ script?: [number, number]; /** Laid by the other side than the caster's (a duel). */ foe?: true };
/** Someone else of the caster's side: a summon (n > 0), or the player (n = 0) when a summon is the one casting. `foe`: of the other side, beside the dummy (a duel). */
export type Body = { n: number; at: Cell; before: Cell | null; foe?: true; /** Nothing pushes nor pulls it; it does not swap places. */ rooted?: true; still?: true };
/** What nothing does to someone: `push` = pushed, pulled, or running up and back; `port` = teleported or swapped. */
export type Hold = { push: boolean; port: boolean };
/** Who is who: the caster, the dummy, or a body of the caster's side by its number. */
export type Who = "me" | "dummy" | number;
/** A trap that went off. `hits`: its lines that reach the dummy, and how far it stood from the centre. The rest reads as for a spell. */
export type Sprung = {
  trap: Laid; by: Who; melee: boolean; away: number;
  hits: Extract<TrapEffect, { do: "hit" }>[]; mp: number; taken: { n: number; turns: number } | null;
  went: number; meWent: number; crash: number;
  /** Everyone of the side it was laid against that it reaches, the dummy as well as the others (a duel). */
  reached: { who: Who; at: Cell; away: number; hits: Extract<TrapEffect, { do: "hit" }>[]; mp: number; taken: { n: number; turns: number } | null; crash: number; states: { state: State; turns: number }[] }[];
};
export type Places = {
  me: Cell; dummy: Cell; walls: ReadonlySet<string>;
  /** Where each stood before its last move (spells that send back). */
  meBefore: Cell | null; dummyBefore: Cell | null;
  /** The player carries the dummy: both are on the player's cell. */
  carried: boolean;
  traps?: Laid[];
  allies?: Body[];
  /** Where the fight takes place: the training field unless said. */
  field?: Field;
  /** The player, who laid the traps and carries the dummy: the caster, unless a summon casts. */
  owner?: "me" | 0;
  /** Whoever a spell pulls from the aimed cell goes there, not to the caster (the Lance). */
  pullTo?: Cell;
  /** Those a state holds in place (a duel). */
  holds?: ReadonlyMap<Who, Hold>;
};
/** `crash`: cells the dummy could not cover because something stopped its push. `went`: cells it covered. `sprung`: the traps set off, in the order they went off. */
export type Moved = Places & { traps: Laid[]; allies: Body[]; crash: number; went: number; sprung: Sprung[]; /** Everybody whose push was stopped, with the cells left. `lined`: somebody in the way, who takes a share of it (half, then a quarter...), as cells. */ crashes: { who: Who; cells: number; lined?: true }[] };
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
export function slide(from: Cell, dir: [number, number], cells: number, busy: (c: Cell) => boolean, trapped: (c: Cell) => boolean, toward?: Cell): { at: Cell; left: number } {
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

/** The board while things move. Every movement goes through here, so that no trap is missed. */
function board(start: Places) {
  const { walls, field, holds } = start;
  const owner = start.owner ?? "me";
  const s = {
    me: { at: start.me, before: start.meBefore }, dummy: { at: start.dummy, before: start.dummyBefore }, allies: (start.allies ?? []).map((a) => ({ ...a })),
    carried: start.carried, traps: start.traps ?? [], sprung: [] as Sprung[],
  };
  const body = (who: Who) => (typeof who === "number" ? s.allies.find((a) => a.n === who)! : s[who]);
  const everyone = (): Who[] => ["dummy", "me", ...s.allies.map((a) => a.n)];
  const wall = (c: Cell) => !inside(c, field) || walls.has(key(c));
  const taken = (c: Cell, but?: Who) => everyone().some((w) => w !== but && same(body(w).at, c));
  const free = (c: Cell) => !wall(c) && !taken(c);
  const trapped = (c: Cell) => s.traps.some((t) => covers(t, c));

  /** Someone stepped on their cell: its traps go off, in the order they were laid. Each leaves the board first, so none goes off twice. */
  const stepped = (who: Who) => {
    const on = s.traps.filter((t) => covers(t, body(who).at)).sort((a, b) => a.n - b.n);
    s.traps = s.traps.filter((t) => !on.includes(t));
    for (const t of on) spring(t, who);
  };
  const go = (who: Who, to: Cell) => {
    const b = body(who);
    if (same(to, b.at)) return;
    b.before = b.at;
    b.at = to;
    if (who === owner && s.carried) s.dummy.at = to;
    stepped(who);
  };
  const swap = (who: Who) => {
    const b = body(who);
    if (("still" in b && b.still) || holds?.get(who)?.port || holds?.get("me")?.port) return;
    [s.me.before, b.before] = [s.me.at, b.at];
    [s.me.at, b.at] = [b.at, s.me.at];
    // The dummy stays on the shoulders of who carries it.
    if (s.carried) s.dummy.at = body(owner).at;
  };
  /** Those standing one behind the other from a cell on: they stop a push, and take a part of it. */
  const lined = (who: Who, from: Cell, dir: [number, number], left: number): Moved["crashes"] => {
    const out: Moved["crashes"] = [];
    for (let c = step(from, dir), share = left / 2; ; c = step(c, dir), share /= 2) {
      const w = everyone().find((x) => x !== who && !(x === "dummy" && s.carried) && same(body(x).at, c));
      if (w === undefined || wall(c)) return out;
      out.push({ who: w, cells: share, lined: true });
    }
  };
  /** Pushes or pulls someone, away from a cell or to it. Returns the cells covered, those lost against an obstacle, and who was in the way. */
  const shove = (who: Who, m: Pick<Move, "kind" | "cells">, from: Cell): { went: number; crash: number; behind: Moved["crashes"] } => {
    const pull = m.kind === "pull";
    const b = body(who);
    if (("rooted" in b && b.rooted) || holds?.get(who)?.push) return { went: 0, crash: 0, behind: [] };
    const was = b.at;
    const dir = pull ? heading(was, from) : heading(from, was);
    if (!dir) return { went: 0, crash: 0, behind: [] };
    const r = slide(was, dir, m.cells, (c) => wall(c) || taken(c, who), trapped, pull ? from : undefined);
    const crash = m.kind === "push" ? r.left : 0;
    const behind = crash ? lined(who, r.at, dir, crash) : [];
    go(who, r.at);
    return { went: dist(was, r.at), crash, behind };
  };
  /** Who a trap reaches is settled when it goes off. The dummy on the player's shoulders is out of reach. */
  function spring(t: Laid, by: Who) {
    const then = new Map(everyone().map((w) => [w, body(w).at]));
    const held = s.carried;
    const zone = (z: { shape: number; p1: number; p2: number }, c: Cell) => inZone(z.shape, z.p1, z.p2, t.at, t.at, c);
    const out: Sprung = { trap: t, by, melee: dist(body(owner).at, s.dummy.at) <= 1, away: dist(t.at, s.dummy.at), hits: [], mp: 0, taken: null, went: 0, meWent: 0, crash: 0, reached: [] };
    s.sprung.push(out);
    // Against whom it was laid: the dummy and those of its side, or the caster and its own when the trap is not from here.
    const against = (w: Who) => (w === "me" ? !!t.foe : w === "dummy" ? !t.foe : !!s.allies.find((a) => a.n === w)!.foe === !t.foe);
    const mark = (w: Who) => {
      let r = out.reached.find((x) => x.who === w);
      if (!r) out.reached.push((r = { who: w, at: then.get(w)!, away: dist(t.at, then.get(w)!), hits: [], mp: 0, taken: null, crash: 0, states: [] }));
      return r;
    };
    for (const e of t.kind.effects) {
      if (e.do !== "move") {
        for (const w of everyone()) {
          if (!against(w) || (w === "dummy" && held) || !zone(e.do === "hit" ? e.hit : e.zone, then.get(w)!)) continue;
          const r = mark(w);
          if (e.do === "hit") r.hits.push(e);
          else if (e.do === "mp") r.mp += e.n;
          else if (e.do === "state") r.states.push({ state: e.state, turns: e.turns });
          else r.taken = { n: e.n, turns: e.turns };
        }
        if (t.foe) continue;
        if (held || !zone(e.do === "hit" ? e.hit : e.zone, then.get("dummy")!)) continue;
        if (e.do === "hit") out.hits.push(e);
        else if (e.do === "mp") out.mp += e.n;
        else if (e.do === "taken") out.taken = { n: e.n, turns: e.turns };
        continue;
      }
      const m = e.move;
      for (const who of everyone()) {
        if (!zone(m, then.get(who)!) || (who === "dummy" && held) || !(against(who) || m.caster)) continue;
        const r = m.kind === "mirrorCenter" ? turn(who, t.at) : shove(who, m, t.at);
        if (r.crash && against(who)) mark(who).crash += r.crash;
        for (const x of r.behind) if (against(x.who)) { mark(x.who).crash += x.cells; if (x.who === "dummy") out.crash += x.cells; }
        if (who === owner) out.meWent += r.went;
        else if (who === "dummy") { out.went += r.went; out.crash += r.crash; }
      }
    }
  }
  /** Teleports to the other side of a cell, when it is free. */
  const turn = (who: Who, center: Cell) => {
    const was = body(who).at;
    const to = mirror(was, center);
    if (!free(to) || holds?.get(who)?.port) return { went: 0, crash: 0, behind: [] };
    go(who, to);
    return { went: dist(was, to), crash: 0, behind: [] };
  };
  const end = (crash = 0, went = 0, crashes: Moved["crashes"] = []): Moved => ({
    me: s.me.at, meBefore: s.me.before, dummy: s.dummy.at, dummyBefore: s.dummy.before, allies: s.allies, carried: s.carried, traps: s.traps, sprung: s.sprung, walls, field, owner, holds, crash, went, crashes,
  });
  return { s, body, wall, free, taken, trapped, go, swap, shove, turn, end };
}

/** Plays the movements of a spell cast on `aim`. Who is in the zone is settled when the spell is cast. */
export function play(moves: Move[], start: Places, aim: Cell): Moved {
  const b = board(start);
  const { s, wall, free } = b;
  let crash = 0;
  let went = 0;
  const crashes: Moved["crashes"] = [];
  const near = dist(start.me, start.dummy) <= 1;
  for (const m of moves) {
    if ((m.when === "near" || m.when === "far") && (m.when === "near") !== near) continue;
    const zone = (c: Cell) => inZone(m.shape, m.p1, m.p2, start.me, aim, c);
    const onDummy = m.enemy && !start.carried && zone(start.dummy);
    const onMe = m.caster === "always" || (m.caster === "zone" && zone(start.me));
    /** Everybody else the movement reaches: the dummy, then the others. Pulled: the closest first; pushed: the farthest first, so that nobody is in the way. */
    const centre = m.fromCaster ? start.me : aim;
    const order = m.kind === "pull" ? 1 : -1;
    const others = (start.allies ?? []).filter((a) => (a.foe ? m.enemy : m.ally) && zone(a.at)).sort((x, y) => order * (dist(x.at, centre) - dist(y.at, centre))).map((a): Who => a.n);
    const reached: Who[] = [...(onDummy ? ["dummy" as const] : []), ...others];
    const first = reached[0];
    if ((m.when === "ram" || m.when === "beside") && (first === undefined || dist(s.me.at, b.body(first).at) !== 1)) continue;
    switch (m.kind) {
      case "push":
      case "slide":
      case "pull": {
        // From the centre of the zone, or from the caster for whoever stands on it.
        const from = (who: Cell) => (m.when === "ram" ? s.me.at : m.kind === "pull" && start.pullTo && same(who, aim) ? start.pullTo : m.fromCaster || same(who, aim) ? start.me : aim);
        // As many cells as there were between them.
        const cells = m.when === "ram" ? Math.min(m.cells, dist(start.me, aim)) : m.cells;
        const far = (w: Who) => dist(b.body(w).at, centre);
        for (const w of reached.sort((x, y) => order * (far(x) - far(y)))) {
          const r = b.shove(w, { kind: m.kind, cells }, from(b.body(w).at));
          if (w === "dummy") { went += r.went; crash += r.crash; }
          if (r.crash) crashes.push({ who: w, cells: r.crash }, ...r.behind);
        }
        if (onMe && !same(start.me, aim)) crashes.push(...b.shove("me", m, from(s.me.at)).behind);
        break;
      }
      case "pushTo": {
        // Peur: the fighter beside the caster goes to the aimed cell.
        const beside = ([...(m.enemy && !s.carried ? ["dummy" as const] : []), ...s.allies.filter((a) => (a.foe ? m.enemy : m.ally)).map((a) => a.n)] as Who[]).find((w) => {
          const dir = dist(s.me.at, b.body(w).at) === 1 && heading(s.me.at, b.body(w).at);
          return dir && aligned(s.me.at, aim) && same(aim, step(s.me.at, dir, dist(s.me.at, aim)));
        });
        if (beside === undefined) break;
        const r = b.shove(beside, { kind: "slide", cells: dist(b.body(beside).at, aim) }, s.me.at);
        if (beside === "dummy") went += r.went;
        break;
      }
      case "advance":
      case "recoil": {
        const dir = first !== undefined && !start.holds?.get("me")?.push && (m.kind === "advance" ? heading(s.me.at, b.body(first).at) : heading(b.body(first).at, s.me.at));
        if (dir) {
          const r = slide(s.me.at, dir, m.cells, (c) => wall(c) || b.taken(c, "me"), b.trapped, m.kind === "advance" ? b.body(first).at : undefined);
          b.go("me", r.at);
          // Stopped on its way back, the caster takes the push too (read in the game's fight log, 28/12/2026).
          if (m.kind === "recoil" && r.left) crashes.push({ who: "me", cells: r.left });
        }
        break;
      }
      case "approach": {
        // Towards the aimed cell, whoever or whatever stands there.
        const dir = start.holds?.get("me")?.push ? null : heading(s.me.at, aim);
        if (dir) b.go("me", slide(s.me.at, dir, m.cells, (c) => wall(c) || b.taken(c, "me"), b.trapped, aim).at);
        break;
      }
      case "jump": {
        if (start.holds?.get("me")?.port) break;
        if (free(aim)) b.go("me", aim);
        else if (m.shape === 108 && !same(aim, s.me.at)) {
          // "The first free cell between the target and the caster".
          const dir = heading(aim, s.me.at);
          for (let c = dir && step(aim, dir); dir && c && inside(c, start.field) && !same(c, s.me.at); c = step(c, dir)) if (free(c)) { b.go("me", c); break; }
        }
        break;
      }
      case "swap":
        if (first !== undefined) b.swap(first);
        break;
      case "mirror": {
        const pivot = zone(start.dummy) && !s.carried ? "dummy" : others[0];
        if (pivot !== undefined) b.turn("me", b.body(pivot).at);
        break;
      }
      case "mirrorTarget":
        if (first !== undefined) b.turn(first, s.me.at);
        break;
      case "mirrorCenter":
        for (const w of reached) b.turn(w, aim);
        if (onMe) b.turn("me", aim);
        break;
      case "back": {
        for (const w of [...reached, ...(onMe ? ["me" as const] : [])]) {
          const { before } = b.body(w);
          if (before && free(before) && !start.holds?.get(w)?.port) b.go(w, before);
        }
        break;
      }
      case "carry":
        if (onDummy && !s.carried) { s.carried = true; s.dummy = { at: s.me.at, before: s.dummy.at }; }
        break;
      case "throw":
        // The dummy leaves the caster's cell, so its "previous place" stays the one it was carried from.
        if (start.carried && s.carried && !wall(aim) && !b.taken(aim, "dummy")) { const was = s.dummy.before; s.carried = false; b.go("dummy", aim); if (!s.sprung.length) s.dummy.before = was; }
        break;
    }
  }
  return b.end(crash, went, crashes);
}

/** Someone steps onto a cell (on foot, or placed there by hand): the traps of that cell go off. */
export function stepTo(who: Who, to: Cell, start: Places): Moved {
  const b = board(start);
  b.go(who, to);
  return b.end();
}

/** The caster of the board by itself: pushed away from a cell, or pulled to it. `crash`: cells lost against an obstacle, `behind`: who was in the way. */
export function shoveMe(kind: "push" | "pull", cells: number, from: Cell, start: Places): { end: Moved; crash: number; behind: Moved["crashes"] } {
  const b = board(start);
  const { crash, behind } = b.shove("me", { kind, cells }, from);
  return { end: b.end(crash), crash, behind };
}

/** The board as summon `n` sees it: it is the caster, and the player one of the others. */
export function seenBy(n: number, p: Places): Places {
  const a = n ? p.allies?.find((x) => x.n === n) : undefined;
  return a ? { ...p, me: a.at, meBefore: a.before, owner: 0, allies: [{ n: 0, at: p.me, before: p.meBefore }, ...p.allies!.filter((x) => x.n !== n)] } : p;
}
/** Back to the player's side after summon `n` has acted. */
export function seenByPlayer(n: number, m: Moved): Moved {
  const player = n ? m.allies.find((x) => x.n === 0) : undefined;
  if (!player) return m;
  return {
    ...m, me: player.at, meBefore: player.before, owner: "me", allies: [...m.allies.filter((x) => x.n !== 0), { n, at: m.me, before: m.meBefore }],
    sprung: m.sprung.map((s) => ({ ...s, by: s.by === "me" ? n : s.by === 0 ? "me" : s.by })),
  };
}
