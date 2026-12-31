import { describe, expect, it } from "vitest";
import items from "../data/items.json";
import type { Item } from "../model";
import { boosted } from "./bonus";
import { spellHit, type Attacker, type PerElement } from "./damage";
import { at, inZone, key, reach } from "./grid";
import { play } from "./moves";
import { isUsable, limitOf, spellsOf, weaponOf } from "./spells";

const ALL = items as unknown as Item[];
const named = (n: string) => weaponOf(ALL.find((i) => i.k === "weapon" && i.n === n))!;
const zero: PerElement = { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 };
const O = { x: 0, y: 0 };

describe("the weapon of a build in the Poutch", () => {
  it("reads every weapon: damage, or no figure at all", () => {
    for (const i of ALL.filter((x) => x.w)) {
      const w = weaponOf(i)!;
      expect(isUsable(w), i.n).toBe(w.hits.length > 0);
      for (const h of w.hits) expect(h.min >= 0 && h.max >= h.min, i.n).toBe(true);
    }
    expect(weaponOf(undefined)).toBeNull();
  });
  it("keeps the range of the data: a bow has a dead zone, and range bonuses do nothing", () => {
    const bow = named("Nev'Arc");
    expect(bow).toMatchObject({ ap: 5, range: { min: 4, max: 8, line: false }, rangeBoost: false, perTurn: 1 });
    expect(reach(bow.range, O, { x: 3, y: 0 }, new Set())).toBe("range");
    expect(reach(bow.range, O, { x: 5, y: 2 }, new Set())).toBe("ok");
  });
  it("plays the movement written on it: Lance-Éclair de Menalt pushes by 3 cells, after its blow", () => {
    const lance = named("Lance-Éclair de Menalt");
    expect(lance.moves).toMatchObject([{ kind: "push", cells: 3, enemy: true, before: false }]);
    expect(lance.weapon!.others.some((e) => e[0] === 225)).toBe(false);
    expect(named("Zarbappeau").moves).toMatchObject([{ kind: "pull", cells: 2 }]);
    const place = (dummy: { x: number; y: number }, walls: string[] = []) => play(lance.moves, { me: at(2, 10), dummy, walls: new Set(walls), meBefore: null, dummyBefore: null, carried: false }, dummy);
    const [near, next] = [{ x: at(2, 10).x + 1, y: at(2, 10).y }, { x: at(2, 10).x + 2, y: at(2, 10).y }];
    expect(place(near)).toMatchObject({ went: 3, crash: 0 });
    // Against a wall, the three cells are damage.
    expect(place(near, [key(next)])).toMatchObject({ went: 0, crash: 3 });
  });
  it("lets an axe strike in diagonal, a staff only in a line with a zone across", () => {
    const axe = named("Hache du Yondanwa");
    expect([reach(axe.range, O, { x: 1, y: 1 }, new Set()), reach(axe.range, O, { x: 2, y: 0 }, new Set())]).toEqual(["ok", "range"]);
    const staff = weaponOf(ALL.find((i) => i.w?.z === "T1" && i.w.r[1] === 2 && i.w.l && i.f.some((e) => e[0] === 198)))!;
    expect(reach(staff.range, O, { x: 1, y: 1 }, new Set())).toBe("line");
    const h = staff.hits[0];
    expect([inZone(h.shape, h.p1, h.p2, O, { x: 1, y: 0 }, { x: 1, y: 1 }), inZone(h.shape, h.p1, h.p2, O, { x: 1, y: 0 }, { x: 2, y: 0 })]).toEqual([true, false]);
  });
  it("adds the weapon's bonus to each line on a critical hit, and stops at its strikes per turn", () => {
    const w = named("Chakrams d'Elil");
    expect(w.crit.map((h, i) => h.min - w.hits[i].min)).toEqual(w.hits.map(() => 6));
    const once = { spell: w.id, turn: 1, onTarget: true };
    expect(limitOf(w, { ap: 12, turn: 1, casts: [once], onTarget: true })).toBeNull();
    expect(limitOf(w, { ap: 12, turn: 1, casts: [once, once], onTarget: true })).toBe("turn");
  });
  it("counts weapon damage, not spell damage", () => {
    const a: Attacker = { chars: zero, power: 0, damage: 0, elementDamage: zero, critDamage: 0, spellPct: 100, weaponPct: 10, meleePct: 0, rangedPct: 0 };
    const hit = [{ kind: "damage" as const, el: "a" as const, min: 100, max: 100, shape: 80, p1: 0, p2: 0 }];
    const t = { resistPct: zero, resistFlat: zero };
    expect([spellHit(hit, false, a, t)!.min, spellHit(hit, false, a, t, { weapon: true })!.min]).toEqual([200, 110]);
  });
  const cells = (n: string, aim: { x: number; y: number }) => {
    const h = named(n).hits[0];
    const out: string[] = [];
    for (let x = -4; x <= 8; x++) for (let y = -4; y <= 4; y++) if (inZone(h.shape, h.p1, h.p2, O, aim, { x, y })) out.push(`${x},${y}`);
    return out;
  };
  const one = (z: string) => ALL.find((i) => i.w?.z === z && weaponOf(i)!.hits.length)!.n;
  it("opens a shovel's cone behind the aimed cell, and brings a scythe's arms back beside the caster", () => {
    expect(cells(one("V1"), { x: 1, y: 0 })).toEqual(["1,0", "2,-1", "2,0", "2,1"]);
    expect(cells(one("U1"), { x: 2, y: 0 })).toEqual(["1,-1", "1,1", "2,0"]);
    expect(cells(one("U1"), { x: 1, y: 0 })).toEqual(["0,-1", "0,1", "1,0"]);
    expect(cells(one("L3"), { x: 1, y: 0 })).toEqual(["1,0", "2,0", "3,0", "4,0"]);
  });
  it("takes 10% off per cell away from the aimed one, up to the weapon's limit", () => {
    const a: Attacker = { chars: zero, power: 0, damage: 0, elementDamage: zero, critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0 };
    const t = { resistPct: zero, resistFlat: zero };
    const line = [{ kind: "damage" as const, el: "a" as const, min: 100, max: 100, shape: 86, p1: 1, p2: 0, steps: 2 }];
    expect([0, 1, 2, 3].map((away) => spellHit(line, false, a, t, { weapon: true, away })!.min)).toEqual([100, 90, 80, 80]);
  });
  it("Weapon Skill adds power to the weapon alone, for three turns", () => {
    const skill = spellsOf(11).find((s) => s.id === 3506)!;
    expect(skill).toMatchObject({ status: "bonus", ap: 2, cooldown: 5, level: 30 });
    expect(skill.buffs).toMatchObject([{ stat: "weaponPower", min: 300, duration: 3, on: "self" }]);
    const plain: Attacker = { chars: zero, power: 0, damage: 0, elementDamage: zero, critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0 };
    const a = boosted(plain, [{ who: 0, stat: "weaponPower", value: 300, turns: 3, wait: 0, spell: 3506, n: 0 }]);
    const t = { resistPct: zero, resistFlat: zero };
    const hit = [{ kind: "damage" as const, el: "a" as const, min: 100, max: 100, shape: 80, p1: 0, p2: 0 }];
    expect(spellHit(hit, false, a, t, { weapon: true })!.avg).toBe(400);
    expect(spellHit(hit, false, a, t)!.avg).toBe(100);
  });
  it("reads every common spell that deals damage", () => {
    expect(spellsOf(11).filter((s) => s.common && s.hiddenDamage).map((s) => s.name[0])).toEqual([]);
    expect(spellsOf(11).find((s) => s.id === 364)).toMatchObject({ status: "random", unsureBuffs: true });
  });
});
