import { describe, expect, it } from "vitest";
import { ARENAS, arenaFor, startsOf } from "./arenas";
import { dist, iso, key, reach, sees, walk, type Cell } from "./grid";
import { play } from "./moves";

const parse = (k: string): Cell => { const [x, y] = k.split(",").map(Number); return { x, y }; };
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

describe("Kolizeum arenas", () => {
  it("fits each arena in its frame, on whole cells", () => {
    expect(ARENAS.map((a) => a.team)).toEqual([false, false, true, true]);
    for (const a of ARENAS) {
      for (const c of [...a.field.cells, ...[...a.walls].map(parse)]) {
        expect(Number.isInteger(c.x) && Number.isInteger(c.y)).toBe(true);
        const p = iso(c, 2);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.x + 2).toBeLessThanOrEqual(a.field.wide + 1);
      }
    }
  });
  it("is the same seen from either side", () => {
    for (const a of ARENAS) {
      const all = [...a.field.cells, ...[...a.walls].map(parse)];
      const mid = (f: (c: Cell) => number) => Math.min(...all.map(f)) + Math.max(...all.map(f));
      const [sx, sy] = [mid((c) => c.x), mid((c) => c.y)];
      const other = (c: Cell) => key({ x: sx - c.x, y: sy - c.y });
      for (const c of a.field.cells) expect(a.field.on.has(other(c))).toBe(true);
      for (const w of a.walls) expect(a.walls.has(other(parse(w)))).toBe(true);
      expect(other(a.me)).toBe(key(a.dummy));
    }
  });
  it("keeps an arena of the right kind when the teams change size", () => {
    expect([arenaFor(1, 1), arenaFor(2, 1), arenaFor(1, 3), arenaFor(4, 2), arenaFor(3, 1), arenaFor(null, 2)]).toEqual([1, 2, 3, 4, 1, null]);
  });
  it("starts both sides on the field, and lets them meet around the obstacles", () => {
    for (const a of ARENAS) {
      expect(a.field.on.has(key(a.me)) && a.field.on.has(key(a.dummy))).toBe(true);
      expect(walk(a.me, a.dummy, a.walls, 99, a.field)).not.toBeNull();
      expect([...a.walls].some((k) => a.field.on.has(k))).toBe(false);
    }
  });
  it("hides what stands behind an obstacle, and stops a push against it", () => {
    let tried = 0;
    for (const a of ARENAS) for (const k of a.walls) {
      const w = parse(k);
      for (const [dx, dy] of SIDES) {
        const [near, me, behind] = [1, 2, -1].map((n) => ({ x: w.x + dx * n, y: w.y + dy * n }));
        if (![near, me].every((c) => a.field.on.has(key(c)))) continue;
        tried++;
        expect(sees(me, behind, a.walls)).toBe(false);
        const end = play([{ kind: "push", cells: 3, shape: 80, p1: 0, p2: 0, enemy: true, ally: false, caster: false, fromCaster: true } as never], { me, dummy: near, walls: a.walls, field: a.field, meBefore: null, dummyBefore: null, carried: false }, near);
        expect(end.dummy).toEqual(near);
        expect(end.crash).toBe(3);
      }
    }
    expect(tried).toBeGreaterThan(50);
  });
  it("finds a start for each player of a team, near its own and apart from the others", () => {
    for (const a of [null, ...ARENAS]) for (const n of [1, 2, 3]) {
      const l = startsOf(a, n);
      expect(new Set(l.map(key)).size).toBe(2 * n);
      if (a) expect(l.slice(0, 2)).toEqual([a.me, a.dummy]);
      l.forEach((c, i) => {
        if (a) expect(a.field.on.has(key(c)) && !a.walls.has(key(c))).toBe(true);
        // On its own half, and not stuck to a teammate.
        expect(dist(c, l[i % 2])).toBeLessThan(dist(c, l[1 - (i % 2)]));
        for (const [j, o] of l.entries()) if (j !== i) expect(dist(c, o)).toBeGreaterThan(1);
      });
    }
  });
  it("lets a spell go over a hole", () => {
    // Two cells of the field with one that is neither floor nor obstacle between them.
    const found = ARENAS.flatMap((a) => a.field.cells.flatMap((c) => {
      const [hole, far] = [1, 2].map((n) => ({ x: c.x + n, y: c.y }));
      return !a.field.on.has(key(hole)) && !a.walls.has(key(hole)) && a.field.on.has(key(far)) ? [{ a, c, far }] : [];
    }));
    expect(found.length).toBeGreaterThan(0);
    for (const { a, c, far } of found) expect(reach({ min: 1, max: 5 }, c, far, a.walls)).toBe("ok");
  });
});
