import { describe, expect, it } from "vitest";
import { initials, specIconUrl, SPEC_ICON_FILES } from "./spec-icons";

const SPECS: Record<string, string[]> = {
  "Death Knight": ["Blood", "Frost", "Unholy"],
  "Demon Hunter": ["Havoc", "Vengeance", "Devourer"],
  Druid: ["Balance", "Feral", "Guardian", "Restoration"],
  Evoker: ["Devastation", "Preservation", "Augmentation"],
  Hunter: ["Beast Mastery", "Marksmanship", "Survival"],
  Mage: ["Arcane", "Fire", "Frost"],
  Monk: ["Brewmaster", "Mistweaver", "Windwalker"],
  Paladin: ["Holy", "Protection", "Retribution"],
  Priest: ["Discipline", "Holy", "Shadow"],
  Rogue: ["Assassination", "Outlaw", "Subtlety"],
  Shaman: ["Elemental", "Enhancement", "Restoration"],
  Warlock: ["Affliction", "Demonology", "Destruction"],
  Warrior: ["Arms", "Fury", "Protection"],
};

describe("spec icons", () => {
  const all = Object.entries(SPECS).flatMap(([c, ss]) => ss.map((s) => [c, s] as const));
  it("covers the 40 specializations with an icon or a readable badge", () => {
    expect(all).toHaveLength(40);
    for (const [c, s] of all) {
      expect(specIconUrl(c, s) !== null || initials(s, c).length === 2, `${c} ${s}`).toBe(true);
    }
  });
  it("has an icon for every spec but the newest, each file distinct", () => {
    expect(all.filter(([c, s]) => !specIconUrl(c, s))).toEqual([["Demon Hunter", "Devourer"]]);
    expect(new Set(Object.values(SPEC_ICON_FILES)).size).toBe(Object.keys(SPEC_ICON_FILES).length);
  });
  it("makes two-letter initials", () => {
    expect(initials("Beast Mastery", "Hunter")).toBe("BM");
    expect(initials("Fire", "Mage")).toBe("Fi");
    expect(initials(null, "Mage")).toBe("Ma");
  });
});
