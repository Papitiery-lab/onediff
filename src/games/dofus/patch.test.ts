import { describe, expect, it } from "vitest";
import spells from "./data/spells.json";
import damage from "./data/spell-damage.json";
import items from "./data/items.json";
import sets from "./data/sets.json";
import { classVerdict, diffItem, diffSet, diffSpell, makePatch, verdictOf, type Snapshot, type SpellRow } from "./patch";
import type { Item, ItemSet } from "./model";

const S: SpellRow = { i: 1, c: 11, n: "Sort", e: "Spell", d: ["x", "x"], img: "", ap: 4, r: [1, 4], cr: 10, pt: 2, cd: 0, line: false, los: true };
const dmg = (min: number, max: number, el = "a", s = "ok") => ({ s, r: [[1, 4, [["d", el, min, max, 80, 1, 0]], [], []]] }) as never;

describe("Dofus patch comparison", () => {
  it("says which way each spell number helps", () => {
    const l = diffSpell(S, { ...S, ap: 3, r: [2, 6], pt: 0, cd: 2, los: false });
    expect(Object.fromEntries(l.map((x) => [x.k, x.m]))).toEqual({ ap: "buff", rangeMin: "nerf", rangeMax: "buff", perTurn: "buff", cooldown: "nerf", losOff: "buff" });
    expect(verdictOf(l)).toBe("mixed");
  });
  it("compares damage only when both sides have a number", () => {
    expect(diffSpell(S, S, dmg(20, 24), dmg(22, 26))).toEqual([{ k: "damage", el: "a", a: "20–24", b: "22–26", m: "buff" }]);
    expect(diffSpell(S, S, dmg(20, 24), dmg(20, 24, "f"))[0].m).toBe("change");
    expect(diffSpell(S, S, dmg(20, 24, "a", "x"), dmg(30, 34))).toEqual([]);
  });
  it("mentions a new description only when no number moved", () => {
    expect(diffSpell(S, { ...S, d: ["y", "y"] })).toEqual([{ k: "text", m: "change" }]);
    expect(diffSpell(S, { ...S, d: ["y", "y"], ap: 5 }).map((x) => x.k)).toEqual(["ap"]);
  });
  it("reads items and set bonuses, and judges only the stats it knows", () => {
    const it0 = { i: 1, n: "a", e: "a", k: "hat", t: 27, l: 200, ic: 1, f: [[9, 100, 200], [9999, 1, 1]] } as Item;
    expect(diffItem(it0, { ...it0, f: [[9, 100, 150], [9999, 2, 2], [12, 1, 1]] })).toMatchObject([{ stat: 9, m: "nerf" }, { stat: 9999, m: "change" }, { stat: 12, a: "0", b: "1", m: "buff" }]);
    const set = { i: 1, n: "a", e: "a", l: 1, b: { "2": [[9, 50, 50]] } } as ItemSet;
    expect(diffSet(set, { ...set, b: { "2": [[9, 60, 60]] } })).toMatchObject([{ pieces: 2, a: "50", b: "60", m: "buff" }]);
  });
  it("finds nothing between two copies of today's data, and lists what is new or gone", () => {
    const today = { version: "1", spells, damage, items, sets } as unknown as Snapshot;
    const none = makePatch(today, { ...today, version: "2" }, "2026-12-27");
    expect([none.spells, none.items, none.sets, none.added.items, none.removed.items].map((x) => x.length)).toEqual([0, 0, 0, 0, 0]);
    const p = makePatch({ ...today, items: today.items.slice(1) }, { ...today, version: "2", spells: today.spells.slice(1) }, "2026-12-27");
    expect([p.added.items.length, p.removed.spells.length]).toEqual([1, 1]);
  });
  it("sums up a class", () => {
    expect(classVerdict([{ v: "buff" }, { v: "change" }])).toBe("buff");
    expect(classVerdict([{ v: "buff" }, { v: "nerf" }])).toBe("mixed");
  });
});
