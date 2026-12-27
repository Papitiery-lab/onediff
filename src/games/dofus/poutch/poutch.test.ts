import { describe, expect, it } from "vitest";
import { dist, reach, sees, key } from "./grid";
import { bestElement, hit, hitRange, type Attacker, type Target } from "./damage";

const zero = { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 };
const me: Attacker = { power: 0, damage: 0, elementDamage: { ...zero }, spellDamagePct: 0, chars: { ...zero, air: 100 } };
const dummy: Target = { resistPct: { ...zero }, resistFlat: { ...zero } };

describe("grid", () => {
  it("uses the Manhattan distance", () => expect(dist({ x: 0, y: 0 }, { x: 2, y: 3 })).toBe(5));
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
});

describe("provisional damage", () => {
  it("finds the best element", () => expect(bestElement({ ...zero, fire: 300, air: 200 })).toBe("fire"));
  it("scales with the characteristic and resistances", () => {
    expect(hit(20, "air", me, dummy)).toBe(40);
    expect(hit(20, "air", me, { ...dummy, resistPct: { ...zero, air: 50 } })).toBe(20);
    expect(hit(20, "air", me, { ...dummy, resistFlat: { ...zero, air: 5 } })).toBe(35);
  });
  it("never goes below zero and keeps min <= max", () => {
    expect(hit(1, "air", me, { ...dummy, resistFlat: { ...zero, air: 99 } })).toBe(0);
    const r = hitRange(22, 26, "air", me, dummy);
    expect(r.min).toBeLessThanOrEqual(r.max);
  });
});
