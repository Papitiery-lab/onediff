import { describe, expect, it } from "vitest";
import type { Hit } from "../spell-damage";
import { bestElement, hit, spellHit, worstElement, type Attacker, type Target } from "./damage";
import { at, cellAt, COLS, dist, FIELD, inside, inZone, iso, key, reach, ROWS, sees, walk } from "./grid";

const zero = { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 };
const me: Attacker = { power: 0, damage: 0, elementDamage: { ...zero }, critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, chars: { ...zero, air: 100 } };
const dummy: Target = { resistPct: { ...zero }, resistFlat: { ...zero } };
const code = (c: string) => c.charCodeAt(0);
const line = (el: Hit["el"], min: number, max: number): Hit => ({ kind: "damage", el, min, max, shape: 80, p1: 1, p2: 0 });

describe("field", () => {
  it("has one whole cell per place, neighbours one step apart", () => {
    expect(new Set(FIELD.map(key)).size).toBe(ROWS * COLS);
    expect(FIELD.every((c) => Number.isInteger(c.x) && Number.isInteger(c.y))).toBe(true);
    expect(dist(at(3, 10), at(3, 11))).toBe(1);
    expect(dist(at(3, 10), at(4, 10))).toBe(2);
  });
  it("blocks sight on an obstacle between", () => {
    const o = new Set([key({ x: 1, y: 0 })]);
    expect(sees({ x: 0, y: 0 }, { x: 2, y: 0 }, o)).toBe(false);
    expect(sees({ x: 0, y: 0 }, { x: 0, y: 2 }, o)).toBe(true);
  });
  it("checks range, line and sight", () => {
    const none = new Set<string>();
    expect(reach({ min: 1, max: 1 }, { x: 0, y: 0 }, { x: 2, y: 0 }, none)).toBe("range");
    expect(reach({ min: 1, max: 4, line: true }, { x: 0, y: 0 }, { x: 1, y: 1 }, none)).toBe("line");
    expect(reach({ min: 1, max: 4 }, { x: 0, y: 0 }, { x: 2, y: 2 }, none)).toBe("ok");
  });
  it("walks around what blocks the way, within the MP left", () => {
    const from = at(3, 12);
    const to = { x: from.x + 2, y: from.y };
    expect(inside(to)).toBe(true);
    expect(walk(from, to, new Set(), 3)).toBe(2);
    expect(walk(from, to, new Set([key({ x: from.x + 1, y: from.y })]), 3)).toBe(null);
    expect(walk(from, to, new Set([key({ x: from.x + 1, y: from.y })]), 4)).toBe(4);
  });
});

describe("zones", () => {
  const from = { x: 0, y: 0 };
  const aim = { x: 3, y: 0 };
  const n = (shape: string, p1: number, p2 = 0) => {
    let count = 0;
    for (let x = -3; x < 10; x++) for (let y = -6; y < 7; y++) if (inZone(code(shape), p1, p2, from, aim, { x, y })) count++;
    return count;
  };
  it("covers the right number of cells", () => {
    expect([n("P", 1), n("C", 2), n("X", 1), n("G", 1), n("+", 1), n("O", 2), n("T", 1), n("L", 2)]).toEqual([1, 13, 5, 9, 5, 8, 3, 3]);
  });
  it("extends a line away from the caster and a T across", () => {
    expect(inZone(code("L"), 2, 0, from, aim, { x: 5, y: 0 })).toBe(true);
    expect(inZone(code("L"), 2, 0, from, aim, { x: 2, y: 0 })).toBe(false);
    expect(inZone(code("T"), 1, 0, from, aim, { x: 3, y: 1 })).toBe(true);
  });
});

describe("provisional damage", () => {
  it("finds the best and the worst element", () => {
    const c = { ...zero, fire: 300, air: 200, water: 50, earth: 80 };
    expect([bestElement(c), worstElement(c)]).toEqual(["fire", "water"]);
  });
  it("scales with the characteristic, the bonuses and the resistances", () => {
    expect(hit(20, "air", me, dummy)).toBe(40);
    expect(hit(20, "air", me, { ...dummy, resistPct: { ...zero, air: 50 } })).toBe(20);
    expect(hit(20, "air", me, { ...dummy, resistFlat: { ...zero, air: 5 } })).toBe(35);
    expect(hit(20, "air", { ...me, meleePct: 10 }, dummy, { melee: true })).toBe(44);
    expect(hit(20, "air", { ...me, meleePct: 10 }, dummy)).toBe(40);
    expect(hit(20, "air", { ...me, critDamage: 7 }, dummy, { crit: true })).toBe(47);
  });
  it("adds the lines of a spell, except when only one of them lands at random", () => {
    const hits = [line("a", 10, 12), line("f", 30, 40)];
    expect(spellHit(hits, false, me, dummy)).toEqual({ min: 50, max: 64, avg: 57 });
    expect(spellHit(hits, true, me, dummy)).toEqual({ min: 20, max: 40, avg: 30 });
    expect(spellHit([], false, me, dummy)).toBe(null);
  });
  it("never goes below zero", () => expect(hit(1, "air", me, { ...dummy, resistFlat: { ...zero, air: 99 } })).toBe(0));
});

describe("the cell a finger means", () => {
  const c = at(3, 10);
  const p = iso(c, 44);
  it("is the one touched when it can be used", () => expect(cellAt(p.x + 6, p.y + 3, 44, () => true)).toEqual(c));
  it("moves to a usable neighbour, never further", () => {
    const beside = at(3, 11);
    expect(cellAt(p.x, p.y + 4, 44, (x) => key(x) === key(beside))).toEqual(beside);
    expect(cellAt(p.x, p.y, 44, (x) => key(x) === key(at(3, 16)))).toEqual(c);
  });
  it("is nothing outside the field", () => expect(cellAt(-500, -500, 44, () => true)).toBeNull());
});
