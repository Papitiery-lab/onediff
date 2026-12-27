import { describe, expect, it } from "vitest";
import type { Move } from "../spell-damage";
import { trap as decodeTrap } from "../../../../scripts/dofus-spell-decode.mjs";
import { trapHits, type Attacker, type Target } from "./damage";
import { at, same, type Cell } from "./grid";
import { play, stepTo, type Laid, type Places } from "./moves";
import { spellsOf } from "./spells";

const ME = at(2, 10);
const go = (dx: number, dy = 0): Cell => ({ x: ME.x + dx, y: ME.y + dy });
const SRAM = spellsOf(4);
const kind = (name: string) => SRAM.find((s) => s.name[0] === name)!.trap!;
const lay = (n: number, name: string, c: Cell): Laid => ({ n, spell: n, at: c, kind: kind(name) });
const places = (traps: Laid[], p: Partial<Places> = {}): Places => ({ me: ME, dummy: go(2), walls: new Set(), meBefore: null, dummyBefore: null, carried: false, traps, ...p });
const mv = (k: Move["kind"], cells = 0): Move => ({ kind: k, cells, shape: 80, p1: 1, p2: 0, enemy: true, ally: false, caster: "", fromCaster: false, before: false, when: "" });
const names = (m: { sprung: { trap: Laid }[] }) => m.sprung.map((s) => s.trap.n);

describe("traps of the Sram, from the data", () => {
  it("reads the zone that sets them off, their damage and their moves", () => {
    expect(kind("Piège Répulsif")).toMatchObject({ zone: { shape: 88, p1: 1 }, effects: [{ do: "move", move: { kind: "push", cells: 2 } }, { do: "hit", hit: { el: "a", min: 14, max: 17 } }], other: false });
    expect(kind("Piège Fangeux").effects).toMatchObject([{ do: "hit", hit: { el: "w", min: 33, max: 37 } }, { do: "mp", n: 2 }]);
    expect(kind("Piège Mortel").effects).toMatchObject([{ life: "over", hit: { min: 39 } }, { life: "under", hit: { min: 49 } }]);
    // The poison of Insidieux and what Funeste gains from the enemies around are said, not counted.
    expect([kind("Piège Insidieux").other, kind("Piège Funeste").other]).toEqual([true, true]);
  });
  it("takes the sub-spell at the rank the trap names", () => {
    const e = (n: number) => ({ effectId: 97, diceNum: n, diceSide: n, targetMask: "a,A", triggers: "I", zoneDescr: { shape: 80, param1: 1, param2: 0 } });
    const got = decodeTrap([{ effectId: 400, diceNum: 7, diceSide: 2, zoneDescr: { shape: 80, param1: 1, param2: 0 } }], () => [{ grade: 1, effects: [e(10)] }, { grade: 2, effects: [e(20)] }, { grade: 3, effects: [e(30)] }]);
    expect(got![3][0].slice(0, 5)).toEqual(["h", "d", "e", 20, 20]);
  });
});

describe("setting traps off", () => {
  it("stops a push on the trap, without pushback damage", () => {
    const m = play([mv("push", 4)], places([lay(1, "Piège Mortel", go(3))]), go(2));
    expect(m).toMatchObject({ dummy: go(3), went: 1, crash: 0, traps: [] });
    expect(m.sprung).toMatchObject([{ by: "dummy", away: 0 }]);
    expect(m.sprung[0].hits).toHaveLength(2);
  });
  it("goes off when pulled or thrown onto it, not when swapped or already there", () => {
    expect(names(play([mv("pull", 3)], places([lay(1, "Piège Mortel", go(3))], { dummy: go(4) }), go(4)))).toEqual([1]);
    expect(names(play([mv("throw")], places([lay(1, "Piège Mortel", go(3))], { dummy: ME, carried: true }), go(3)))).toEqual([1]);
    const there = places([lay(1, "Piège Mortel", ME)]);
    expect(names(play([mv("swap")], there, go(2)))).toEqual([]);
    expect(names(play([], places([lay(1, "Piège Sournois", go(2))]), go(2)))).toEqual([]);
  });
  it("chains: a repulsive trap sends the target onto the next one", () => {
    const m = stepTo("dummy", go(4), places([lay(1, "Piège Répulsif", go(3)), lay(2, "Piège Mortel", go(6))]));
    expect(names(m)).toEqual([1, 2]);
    expect(m.dummy).toEqual(go(6));
  });
  it("sets off the traps of one cell in the order they were laid; one met meanwhile goes first", () => {
    // On go(4): the repulsive one pushes to go(5), where a third waits, before the second of the pile.
    const pile = [lay(1, "Piège Répulsif", go(3)), lay(2, "Piège de Dérive", go(3, 1)), lay(3, "Piège Mortel", go(5))];
    const m = stepTo("dummy", go(4), places(pile));
    expect(names(m)).toEqual([1, 3, 2]);
    // Out of the zone of the second when it goes off: it does nothing.
    expect(m.sprung[2].hits).toEqual([]);
  });
  it("moves the caster too, and never hurts them", () => {
    const m = stepTo("me", go(-1), places([lay(1, "Piège Répulsif", go(0, 0))], { me: go(-3), dummy: go(6) }));
    expect(m.me).toEqual(go(-3));
    expect(m.sprung[0]).toMatchObject({ by: "me", meWent: 2, hits: [] });
  });
  it("counts the cells left as pushback damage against an obstacle", () => {
    const m = stepTo("dummy", go(4), places([lay(1, "Piège Répulsif", go(3))], { walls: new Set([`${go(5).x},${go(5).y}`]) }));
    expect(same(m.dummy, go(4))).toBe(true);
    expect(m.sprung[0].crash).toBe(2);
  });
});

describe("damage of a chain", () => {
  const zero = { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 };
  const a: Attacker = { chars: zero, power: 0, damage: 0, elementDamage: zero, critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0 };
  const t: Target = { resistPct: zero, resistFlat: zero };
  const mortal = { hits: kind("Piège Mortel").effects.flatMap((e) => (e.do === "hit" ? [e] : [])), melee: false, away: 0, crash: 0, taken: null };
  it("hits harder under half the life, the life lost in the chain included", () => {
    expect(trapHits([mortal, mortal], a, t, { left: 60, full: 100 }).map((h) => h.range)).toMatchObject([{ min: 39, max: 43 }, { min: 49, max: 54 }]);
  });
  it("adds trap power and trap damage, and the weakness left by the trap before", () => {
    expect(trapHits([mortal], { ...a, trapPower: 100, trapDamage: 10 }, t, { left: 100, full: 100 })[0].range).toMatchObject({ min: 88, max: 96 });
    const weak = { ...mortal, hits: [], taken: { n: 10, turns: 0 } };
    expect(trapHits([weak, mortal], a, t, { left: 100, full: 100 })[1]).toMatchObject({ range: { min: 42, max: 47 }, before: { taken: 10 } });
  });
  it("loses strength away from the centre, as the data says", () => {
    const frag = kind("Piège à Fragmentation").effects.flatMap((e) => (e.do === "hit" && e.hit.shape === 79 && e.hit.p1 === 2 ? [e] : []));
    expect(trapHits([{ ...mortal, hits: frag, away: 2 }], a, t, { left: 100, full: 100 })[0].range).toMatchObject({ min: 29, max: 32 });
  });
});
