import { describe, expect, it } from "vitest";
import { SC2_ENTRIES, SC2_RACES, dps, entriesOf, entryName, isSc2Race, sc2Entry, type Weapon } from "./units";

describe("SC2 units data", () => {
  it("has unique ids and both names for every entry", () => {
    expect(new Set(SC2_ENTRIES.map((e) => e.id)).size).toBe(SC2_ENTRIES.length);
    for (const e of SC2_ENTRIES) {
      expect(isSc2Race(e.race), e.id).toBe(true);
      expect(e.fr && e.en, e.id).toBeTruthy();
      expect(e.minerals).toBeGreaterThanOrEqual(0);
      expect(e.gas).toBeGreaterThanOrEqual(0);
    }
  });
  it("lists units and buildings for each race", () => {
    for (const r of SC2_RACES) {
      expect(entriesOf(r, "unit").length, r).toBeGreaterThan(5);
      expect(entriesOf(r, "building").length, r).toBeGreaterThan(5);
    }
  });
  it("looks entries up and names them by language", () => {
    const e = SC2_ENTRIES[0];
    expect(sc2Entry(e.id)).toBe(e);
    expect(sc2Entry("nope")).toBeNull();
    expect(entryName(e, "en")).toBe(e.en);
    expect(entryName(e, "fr")).toBe(e.fr);
    expect(isSc2Race("random")).toBe(false);
  });
  it("computes damage per second, with and without a bonus", () => {
    const w: Weapon = { target: "ground", damage: 10, attacks: 2, range: 5, cooldown: 1, bonuses: [] };
    expect(dps(w)).toBe(20);
    expect(dps(w, 5)).toBe(30);
    expect(dps({ ...w, cooldown: 0 })).toBe(0);
  });
});
