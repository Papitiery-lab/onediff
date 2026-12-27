import { describe, expect, it } from "vitest";
import type { Move } from "../spell-damage";
import { pushHit, type Attacker, type Target } from "./damage";
import { at, key, type Cell } from "./grid";
import { heading, play, type Places } from "./moves";

const ME = at(2, 10);
const go = (dx: number, dy = 0): Cell => ({ x: ME.x + dx, y: ME.y + dy });
const places = (p: Partial<Places> = {}): Places => ({ me: ME, dummy: go(2), walls: new Set(), meBefore: null, dummyBefore: null, carried: false, ...p });
const mv = (m: Partial<Move> & Pick<Move, "kind">): Move => ({ cells: 0, shape: 80, p1: 1, p2: 0, enemy: true, ally: false, caster: "", fromCaster: false, before: false, when: "", ...m });

describe("Poutch movements", () => {
  it("pushes away from the caster, and stops on a wall with the cells left", () => {
    expect(play([mv({ kind: "push", cells: 2 })], places(), go(2))).toMatchObject({ dummy: go(4), went: 2, crash: 0, dummyBefore: go(2) });
    expect(play([mv({ kind: "push", cells: 4 })], places({ walls: new Set([key(go(4))]) }), go(2))).toMatchObject({ dummy: go(3), went: 1, crash: 3 });
  });
  it("pushes half the cells in diagonal", () => {
    expect(heading(ME, go(1, 1))).toEqual([1, 1]);
    expect(play([mv({ kind: "push", cells: 4 })], places({ dummy: go(1, 1) }), go(1, 1)).dummy).toEqual(go(3, 3));
  });
  it("pulls up to the caster, never on it, without damage", () => {
    expect(play([mv({ kind: "pull", cells: 9 })], places({ dummy: go(4) }), go(4))).toMatchObject({ dummy: go(1), crash: 0 });
  });
  it("leaves alone who is out of the zone", () => {
    expect(play([mv({ kind: "push", cells: 2 })], places(), go(1)).dummy).toEqual(go(2));
  });
  it("advances to the target, steps back, swaps and jumps", () => {
    const far = places({ dummy: go(4) });
    expect(play([mv({ kind: "advance", cells: 5 })], far, go(4)).me).toEqual(go(3));
    expect(play([mv({ kind: "recoil", cells: 1 })], far, go(4)).me).toEqual(go(-1));
    expect(play([mv({ kind: "swap" })], far, go(4))).toMatchObject({ me: go(4), dummy: ME });
    expect(play([mv({ kind: "jump", enemy: false, caster: "always" })], far, go(2)).me).toEqual(go(2));
    expect(play([mv({ kind: "jump", enemy: false, caster: "always" })], far, go(4)).me).toEqual(ME);
  });
  it("lands on the other side of the target, only on a free cell", () => {
    expect(play([mv({ kind: "mirror" })], places(), go(2)).me).toEqual(go(4));
    expect(play([mv({ kind: "mirror" })], places({ walls: new Set([key(go(4))]) }), go(2)).me).toEqual(ME);
  });
  it("carries the target, then throws it on the aimed cell", () => {
    const held = play([mv({ kind: "carry" })], places({ dummy: go(1) }), go(1));
    expect(held).toMatchObject({ carried: true, dummy: ME });
    expect(play([mv({ kind: "throw" })], held, go(3))).toMatchObject({ carried: false, dummy: go(3), me: ME });
  });
});

describe("push damage", () => {
  const zero = { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 };
  const a: Attacker = { chars: zero, power: 0, damage: 0, elementDamage: zero, critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, level: 200, pushDamage: 68 };
  const t: Target = { resistPct: zero, resistFlat: zero };
  it("grows with the cells left, the push damage and the final damage", () => {
    expect([0, 1, 4].map((n) => pushHit(n, a, t))).toEqual([0, 50, 200]);
    expect(pushHit(4, { ...a, finalPct: 10 }, { ...t, resistPush: 100 })).toBe(110);
  });
});
