import { describe, expect, it } from "vitest";
import { BUILDS, FACTIONS, TIERS, UNITS, factionOf } from "./data";

describe("Dawn of War IV data", () => {
  it("has units, a tier list and a build for each faction", () => {
    for (const f of FACTIONS) {
      expect(UNITS[f.id].length).toBeGreaterThan(0);
      expect(BUILDS[f.id].length).toBeGreaterThan(0);
      expect(Object.values(TIERS[f.id].rows).flat().length).toBeGreaterThan(0);
    }
  });
  it("writes every text in French and English", () => {
    for (const f of FACTIONS)
      for (const u of UNITS[f.id]) {
        expect(u.source.fr && u.source.en).toBeTruthy();
        for (const x of u.facts) expect(x.fr && x.en).toBeTruthy();
      }
  });
  it("falls back to a faction for an unknown id", () => {
    expect(factionOf("nope").id).toBe("adm");
  });
});
