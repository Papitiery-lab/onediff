import { describe, expect, it } from "vitest";
import data from "./data/items.json";
import { PRIMARY, SECONDARY, bestRoll, noFilters, searchItems } from "./item-search";
import { STAT_KEYS, computeBuild, newBuild, type Item } from "./model";

const ITEMS = data as unknown as Item[];
const find = (slot: Parameters<typeof searchItems>[1], over = {}) => searchItems(ITEMS, slot, { ...noFilters(), ...over });

describe("item search", () => {
  it("offers every item of a place, from level 1 to 200, without a cut", () => {
    const hats = find("hat");
    expect(hats).toHaveLength(ITEMS.filter((i) => i.k === "hat").length);
    expect([hats[0].l, hats.at(-1)!.l]).toEqual([200, 1]);
    expect(new Set(find("d1").map((i) => i.k))).toEqual(new Set(["dofus", "trophy", "prysma"]));
  });
  it("keeps a level range, whichever end is typed first", () => {
    const a = find("hat", { min: 51, max: 100 });
    expect(a.length).toBeGreaterThan(20);
    expect(a.every((i) => i.l >= 51 && i.l <= 100)).toBe(true);
    expect(find("hat", { min: 100, max: 51 })).toEqual(a);
  });
  it("keeps the items that give all the wanted stats, best roll first when sorted by one", () => {
    const l = find("hat", { stats: ["str", "crit"], sort: "crit" });
    expect(l.length).toBeGreaterThan(3);
    expect(l.every((i) => bestRoll(i, "str") > 0 && bestRoll(i, "crit") > 0)).toBe(true);
    expect(l.map((i) => bestRoll(i, "crit"))).toEqual(l.map((i) => bestRoll(i, "crit")).sort((a, b) => b - a));
  });
  // finalDmg only comes from passives: no item carries it, so there is nothing to filter on.
  it("offers each stat once, as a primary or a secondary one", () => {
    const all = [...PRIMARY, ...SECONDARY.flatMap((g) => g.keys)];
    expect([...all].sort()).toEqual([...new Set(STAT_KEYS)].filter((k) => k !== "finalDmg").sort());
  });
  it("warns when two prysmaradites are worn", () => {
    const [a, b] = ITEMS.filter((i) => i.k === "prysma").map((i) => i.i);
    const by = new Map(ITEMS.map((i) => [i.i, i]));
    const w = (slots: object) => computeBuild({ ...newBuild("x"), slots }, by, new Map(), undefined).warnings;
    expect(w({ d1: a })).not.toContain("prysma");
    expect(w({ d1: a, d2: b })).toContain("prysma");
  });
});
