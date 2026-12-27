import { describe, expect, it } from "vitest";
import items from "../data/items.json";
import type { Item } from "../model";
import { spellHit, type Attacker, type PerElement } from "./damage";
import { inZone, reach } from "./grid";
import { isUsable, limitOf, weaponOf } from "./spells";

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
});
