/*
 * Several pushes in one turn, for the computer: from which cell, with which spell and in what order an enemy is thrown against a wall, the edge or somebody, then held there.
 * Worked out on the cells alone, which is quick: the turns found are then played on a copy of the fight and compared with the others (brain.ts).
 */
import { pushHit, spellHit } from "./damage";
import { costIn, foesOf, holdOf, limitIn, maxRange, roadsOf, unitsOf, type Duel, type Unit } from "./duel";
import { dist, inZone, same, type Cell, type Field } from "./grid";
import { heading } from "./moves";
import { shovesOf } from "./pushes";
import type { SimSpell } from "./spells";

export type Link = { walk: Cell } | { spell: number; aim: Cell };
export type Chain = { links: Link[]; /** Damage expected, without what else the turn does. */ worth: number; on: number };

const id = (x: number, y: number) => ((x + 64) << 7) | (y + 64);
const of = (c: Cell) => id(c.x, c.y);
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** How many positions are followed at each push, and how many pushes a turn holds. */
const KEPT = 10;
const PUSHES = 7;
/** What is left of the AP is worth something when the target stands this close to an obstacle: 0, 1 or 2 free cells behind it. */
const CLOSE = [0.7, 0.45, 0.25];

const grounds = new WeakMap<ReadonlySet<string>, WeakMap<Field, Uint8Array>>();
/** The cells nobody can be thrown to. */
function solidOf(walls: ReadonlySet<string>, field: Field): Uint8Array {
  let m = grounds.get(walls);
  if (!m) grounds.set(walls, (m = new WeakMap()));
  let g = m.get(field);
  if (!g) {
    g = new Uint8Array(1 << 14).fill(1);
    for (const c of field.cells) if (!walls.has(`${c.x},${c.y}`)) g[of(c)] = 0;
    m.set(field, g);
  }
  return g;
}

type Tool = { s: SimSpell; ap: number; far: number; uses: number; /** Cast around oneself, on the target, or on a cell beside it. */ way: "home" | "on" | "beside"; hit: number };
type State = { me: Cell; to: Cell; ap: number; mp: number; used: number[]; got: number; score: number; links: Link[] };

/** The best turns of pushes against each enemy player, the strongest first. */
export function chainsOf(d: Duel, u: Unit, each = 2): Chain[] {
  const solid = solidOf(d.walls, d.field).slice();
  const all = unitsOf(d).filter((x) => x.id !== u.id);
  for (const x of all) solid[of(x.at)] = 1;
  const out: Chain[] = [];
  for (const them of foesOf(d, u.side)) {
    if (!them.hero || holdOf(them.is).push || them.on !== null || dist(u.at, them.at) > u.mp + 10) continue;
    const tools: Tool[] = [];
    for (const s of u.spells) {
      const shoves = shovesOf(s);
      if (!shoves.length || costIn(d, u, s) > u.ap || limitIn(d, u, s, them.id)) continue;
      const cast = u.casts.filter((c) => c.turn === d.turn && c.spell === s.id);
      const uses = Math.min((s.perTurn || 9) - cast.length, (s.perTarget || 9) - cast.filter((c) => c.on === them.id).length, s.cooldown > 0 ? 1 : 9);
      const far = maxRange(d, u, s);
      const way = s.range.max === 0 ? "home" : inZone(shoves[0].shape, shoves[0].p1, shoves[0].p2, u.at, them.at, them.at) ? "on" : "beside";
      if (uses > 0) tools.push({ s, ap: costIn(d, u, s), far, uses, way, hit: way === "on" ? (spellHit(s.hits, s.status === "random", u.atk, them.res)?.avg ?? 0) : 0 });
    }
    if (!tools.length) continue;
    solid[of(them.at)] = 0;
    const best = follow(d, u, them, tools, solid);
    solid[of(them.at)] = 1;
    // Two turns that end alike say the same thing: another start is worth more than another order.
    const seen = new Set<string>();
    for (const x of best) {
      const same = `${of(x.to)}.${x.used.join()}`;
      if (seen.has(same)) continue;
      seen.add(same);
      out.push({ links: x.links, worth: x.got, on: them.id });
      if (seen.size >= each) break;
    }
  }
  return out.sort((a, b) => b.worth - a.worth);
}

function follow(d: Duel, u: Unit, them: Unit, tools: Tool[], solid: Uint8Array): State[] {
  const crash = new Map<number, number>();
  const crashOf = (cells: number) => { let n = crash.get(cells); if (n === undefined) crash.set(cells, (n = pushHit(cells, u.atk, them.res))); return n; };
  const rate = Math.max(...tools.map((t) => (t.hit + crashOf(shovesOf(t.s).reduce((n, m) => n + m.cells, 0))) / t.ap));
  /** Slides from `at`: where it ends, and the cells lost. */
  const throwIt = (at: Cell, dir: readonly [number, number], cells: number): { at: Cell; left: number } => {
    const [dx, dy] = dir;
    const slant = dx !== 0 && dy !== 0;
    let { x, y } = at;
    let left = slant ? Math.ceil(cells / 2) : cells;
    while (left > 0 && !solid[id(x + dx, y + dy)] && !(slant && (solid[id(x + dx, y)] || solid[id(x, y + dy)]))) { x += dx; y += dy; left--; }
    return { at: x === at.x && y === at.y ? at : { x, y }, left };
  };
  const clear = (a: Cell, b: Cell) => {
    const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    for (let i = 1; i < n; i++) {
      const c = id(Math.round(a.x + ((b.x - a.x) * i) / n), Math.round(a.y + ((b.y - a.y) * i) / n));
      if (solid[c] && c !== of(b)) return false;
    }
    return true;
  };
  /** Where one can walk to from here, the target in the way. */
  const paths = (s: State): { c: Cell; n: number; ap: number }[] => {
    if (!s.links.length) return [{ c: u.at, n: 0, ap: 0 }, ...[...roadsOf(d, u.id).values()].filter((x) => x.from !== null)];
    const seen = new Set([of(s.me), of(s.to)]);
    const l = [{ c: s.me, n: 0, ap: 0 }];
    for (let i = 0; i < l.length; i++) {
      if (l[i].n >= s.mp) break;
      for (const [dx, dy] of SIDES) {
        const c = { x: l[i].c.x + dx, y: l[i].c.y + dy };
        if (solid[of(c)] || seen.has(of(c))) continue;
        seen.add(of(c));
        l.push({ c, n: l[i].n + 1, ap: 0 });
      }
    }
    return l;
  };
  let beam: State[] = [{ me: u.at, to: them.at, ap: u.ap, mp: u.mp, used: tools.map(() => 0), got: 0, score: 0, links: [] }];
  const done: State[] = [];
  for (let n = 0; n < PUSHES && beam.length; n++) {
    const next = new Map<string, State>();
    for (const s of beam) for (const p of paths(s)) {
      if (dist(p.c, s.to) > 10) continue;
      for (let i = 0; i < tools.length; i++) {
        const t = tools[i];
        if (s.used[i] >= t.uses || t.ap > s.ap - p.ap) continue;
        const aims = t.way === "on" ? [s.to] : t.way === "home" ? [p.c] : SIDES.map(([dx, dy]) => ({ x: s.to.x + dx, y: s.to.y + dy }));
        for (const aim of aims) {
          if (t.way !== "home") {
            const away = dist(p.c, aim);
            if (away < t.s.range.min || away > t.far || (t.s.range.line && p.c.x !== aim.x && p.c.y !== aim.y)) continue;
            if (t.way === "beside" && solidOf(d.walls, d.field)[of(aim)]) continue;
            if (t.s.range.sight !== false && !clear(p.c, aim)) continue;
          }
          let to = s.to;
          let lost = 0;
          let touched = false;
          let dir: [number, number] | null = null;
          for (const m of shovesOf(t.s)) {
            if (!inZone(m.shape, m.p1, m.p2, p.c, aim, s.to)) continue;
            dir = heading(m.fromCaster || same(to, aim) ? p.c : aim, to);
            if (!dir) continue;
            touched = true;
            const mine = of(p.c);
            const was = solid[mine];
            solid[mine] = 1;
            const r = throwIt(to, dir, m.cells);
            solid[mine] = was;
            to = r.at;
            lost += r.left;
          }
          if (!touched) continue;
          const got = s.got + crashOf(lost) + t.hit;
          const [ap, mp] = [s.ap - p.ap - t.ap, s.mp - p.n];
          const gap = dir ? (dir[0] !== 0 && dir[1] !== 0 ? 5 : 9) - throwIt(to, dir, 9).left : 9;
          const score = got + rate * ap * (CLOSE[gap] ?? 0.08) + mp;
          const twin = `${of(p.c)}.${of(to)}.${ap}.${i}`;
          const old = next.get(twin);
          if (old && old.score >= score) continue;
          next.set(twin, { me: p.c, to, ap, mp, used: s.used.map((x, k) => x + Number(k === i)), got, score, links: [...s.links, ...(same(p.c, s.me) ? [] : [{ walk: p.c }]), { spell: t.s.id, aim }] });
        }
      }
    }
    // Several cells to do the same thing from: only the best of them goes on.
    const ends = new Map<string, number>();
    beam = [];
    for (const s of [...next.values()].sort((a, b) => b.score - a.score)) {
      const end = `${of(s.to)}.${s.used.join()}`;
      const times = ends.get(end) ?? 0;
      if (times >= 2) continue;
      ends.set(end, times + 1);
      beam.push(s);
      if (beam.length >= KEPT) break;
    }
    done.push(...beam);
  }
  return done.filter((s) => s.got > 0).sort((a, b) => b.got - a.got || b.mp - a.mp);
}
