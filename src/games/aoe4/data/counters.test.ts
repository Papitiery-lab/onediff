import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { availableUnits, counterUnits, edge, type DataUnit } from "./counters";
import fixture from "./__fixtures__/units-counters.json";

const units = fixture as unknown as DataUnit[];

describe("edge", () => {
  it("gives spearmen the upper hand over horsemen thanks to their bonus", () => {
    const fr = availableUnits(units, 2, "fr");
    const r = edge(fr.get("spearman")!, fr.get("horseman")!);
    expect(r.hitA.bonus).toBeGreaterThan(0);
    expect(r.edge).toBeGreaterThan(1);
  });
});

describe("counterUnits", () => {
  it("suggests spearmen against knights, and horsemen against archers", () => {
    const vsKnights = counterUnits(units, { enemy: { knight: 8 }, civ: "english", age: 3 });
    expect(vsKnights[0].key).toBe("spearman");
    expect(vsKnights[0].score).toBeGreaterThan(1);
    expect(vsKnights[0].reason).toMatch(/dégâts bonus contre Knight/);

    const vsArchers = counterUnits(units, { enemy: { archer: 10 }, civ: "fr", age: 3 });
    expect(vsArchers[0].key).toBe("horseman");
  });

  it("does not read technical classes as unit classes", () => {
    // "find_non_siege_land_military" must not trigger the horseman's bonus against siege.
    const out = counterUnits(units, { enemy: { man_at_arms: 10 }, civ: "en", age: 3, limit: 20 });
    expect(out.find((s) => s.key === "horseman")!.reason).not.toMatch(/dégâts bonus/);
  });

  it("suggests crossbowmen against men-at-arms and knights", () => {
    const out = counterUnits(units, { enemy: { man_at_arms: 10, knight: 4 }, civ: "en", age: 3, limit: 3 });
    expect(out.map((s) => s.key)).toContain("crossbowman");
    expect(out.find((s) => s.key === "crossbowman")!.reason).toMatch(/dégâts bonus/);
  });

  it("only offers units of the player's civilization and age", () => {
    const out = counterUnits(units, { enemy: { archer: 5 }, civ: "en", age: 2, limit: 20 });
    expect(out.map((s) => s.key)).not.toContain("crossbowman");
    expect(out.map((s) => s.key)).not.toContain("iron_pagoda");
  });

  it("reads Jin horse archers as data.aoe4world's Mohe Tribesman, both ways", () => {
    const mine = counterUnits(units, { enemy: { spearman: 10 }, civ: "jin_dynasty", age: 3, limit: 20 });
    expect(mine.map((s) => s.key)).toContain("horse_archer");
    expect(mine.map((s) => s.key)).not.toContain("mohe_tribesman");

    const theirs = counterUnits(units, { enemy: { horse_archer: 10 }, civ: "fr", age: 3, enemyCiv: "jin_dynasty" });
    expect(theirs[0].against[0].enemyName).toMatch(/Mohe Tribesman/);
  });

  it("ignores villagers and unknown keys", () => {
    expect(counterUnits(units, { enemy: { villager: 30, unknown_unit: 3 }, civ: "fr", age: 2 })).toEqual([]);
  });
});
