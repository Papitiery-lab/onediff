import { describe, expect, it } from "vitest";
import { CLASSES, CLASS_SPECS, classFromSlug, classSlug, buildHref, raidHref } from "./classes";
import { SPEC_ICON_FILES } from "./spec-icons";

describe("classes", () => {
  it("has 13 classes and every known spec icon belongs to one", () => {
    expect(CLASSES).toHaveLength(13);
    for (const k of Object.keys(SPEC_ICON_FILES)) {
      const [c, s] = k.split("|");
      expect(CLASS_SPECS[c]).toContain(s);
    }
  });
  it("round-trips slugs and builds links", () => {
    expect(classSlug("Death Knight")).toBe("death-knight");
    expect(classFromSlug("death-knight")).toBe("Death Knight");
    expect(classFromSlug("nope")).toBeNull();
    expect(buildHref("Hunter", "Beast Mastery")).toBe("/wow/mythique-plus/builds?classe=Hunter&spec=Beast+Mastery");
    expect(raidHref("Death Knight", "Beast Mastery")).toBe("/wow/guides/builds?classe=DeathKnight&spec=BeastMastery");
  });
});

import { specHref, specFromSlug, pvpHref } from "./classes";
describe("spec hub links", () => {
  it("builds and resolves spec paths", () => {
    expect(specHref("Hunter", "Beast Mastery")).toBe("/wow/classe/hunter/beast-mastery");
    expect(specFromSlug("Hunter", "beast-mastery")).toBe("Beast Mastery");
    expect(pvpHref("Shaman", "Restoration")).toBe("/wow/pvp?mode=shuffle&classe=Shaman&spec=Restoration");
  });
});

import { raceLabel } from "./classes";
describe("race names", () => {
  it("translates Raider.io's English names in French only, and keeps an unknown name", () => {
    expect(raceLabel("Dwarf", "fr")).toBe("Nain");
    expect(raceLabel("Dwarf", "en")).toBe("Dwarf");
    expect(raceLabel("Nain", "fr")).toBe("Nain");
  });
});
