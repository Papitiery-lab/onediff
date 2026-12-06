import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { ecoTechsFor, gatherRates, income, toEcoTechs } from "./eco";

const raw = [
  { id: "wheelbarrow", name: "Wheelbarrow", variations: [{ age: 1, civs: ["fr", "en"], effects: [
    { property: "carryCapacity", select: { id: ["villager"] }, effect: "change", value: 5 },
    { property: "moveSpeed", select: { id: ["villager"] }, effect: "multiply", value: 1.15 },
  ] }] },
  { id: "horticulture", name: "Horticulture", variations: [{ age: 2, civs: ["fr"], effects: [
    { property: "foodGatherRate", select: { id: ["villager"] }, effect: "multiply", value: 1.1 },
  ] }] },
  { id: "professional-scouts", name: "Scouts", variations: [{ age: 2, civs: ["fr"], effects: [
    { property: "huntCarryCapacity", select: { id: ["scout"] }, effect: "change", value: 1 },
  ] }] },
];

describe("eco", () => {
  const techs = toEcoTechs(raw);
  it("keeps villager economy upgrades only", () => {
    expect(techs.map((t) => t.id)).toEqual(["wheelbarrow", "horticulture"]);
    expect(ecoTechsFor(techs, "en", 4).map((t) => t.id)).toEqual(["wheelbarrow"]);
    expect(ecoTechsFor(techs, "fr", 1).map((t) => t.id)).toEqual(["wheelbarrow"]);
  });
  it("applies multipliers and walking", () => {
    const none = gatherRates("fr", []);
    const all = gatherRates("fr", techs);
    expect(none.food.working).toBeCloseTo(0.75);
    expect(all.food.working).toBeCloseTo(0.825);
    expect(all.wood.working).toBeCloseTo(0.75);
    // The wheelbarrow cuts the walking share: wood gets faster without a gather bonus.
    expect(all.wood.perMinute).toBeGreaterThan(none.wood.perMinute);
    expect(none.food.perMinute).toBeLessThan(45);
    expect(none.food.perMinute).toBeGreaterThan(35);
    // Farther drop-off, slower.
    expect(gatherRates("fr", [], { distance: "loin" }).gold.perMinute).toBeLessThan(none.gold.perMinute);
  });
  it("uses civ base rates", () => {
    expect(gatherRates("ab", [], { food: "berry" }).food.working).toBeCloseTo(0.8625);
    expect(gatherRates("kt", []).wood.working).toBeCloseTo(0.63);
  });
  it("derives civilization resources from the main one", () => {
    const r = gatherRates("by", []);
    expect(r.oliveoil.perMinute).toBeCloseTo(r.food.perMinute * 0.15);
    expect(r.silver.perMinute).toBeCloseTo(r.gold.perMinute * 0.4);
  });
  it("turns villagers into income", () => {
    const r = gatherRates("fr", []);
    expect(income({ food: 10, wood: 0, gold: 0, stone: 0, oliveoil: 0, silver: 0 }, r).food).toBeCloseTo(10 * r.food.perMinute);
  });
});
