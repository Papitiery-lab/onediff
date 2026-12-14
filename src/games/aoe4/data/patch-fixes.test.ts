import { describe, expect, it } from "vitest";
import { applyPatchFixes, FIXES } from "./patch-fixes";
import { expand } from "./encyclopedia";

const mv = {
  id: "mounted-villager",
  civs: ["jin"],
  costs: { food: 65, gold: 50, wood: 0, stone: 0, total: 115, popcap: 1, time: 35 },
  variations: [{ id: "mounted-villager-1", civs: ["jin"], costs: { food: 65, gold: 50, wood: 0, stone: 0, total: 115, popcap: 1, time: 35 } }],
};
// all-optimized: the variation keeps only its id, the numbers live on the item and in shared.
const raider = {
  id: "raider-elephant",
  civs: ["tug"],
  hitpoints: 235,
  costs: { food: 180, wood: 40, total: 220, popcap: 2, time: 25 },
  variations: [{ id: "raider-elephant-2", civs: ["tug"] }, { id: "raider-elephant-3", civs: ["tug"] }],
  shared: {
    "raider-elephant-2": { weapons: [{ id: "tusks", damage: 18 }] },
    "raider-elephant-3": { hitpoints: 285, weapons: [{ id: "tusks", damage: 23 }] },
  },
};
const grenadier = {
  id: "grenadier",
  civs: ["by", "ch"],
  variations: [
    { id: "grenadier-4", civs: ["by"], weapons: [{ id: "grenade", damage: 12 }] },
    { id: "grenadier-4", civs: ["ch"], weapons: [{ id: "grenade", damage: 12 }] },
  ],
};

describe("applyPatchFixes (patch 17.1.12388)", () => {
  it("puts the Jin mounted villager at 70 food, total included", () => {
    const [fixed] = applyPatchFixes([mv]);
    expect(fixed.variations[0].costs).toMatchObject({ food: 70, gold: 50, total: 120, time: 35 });
    expect(fixed.costs.food).toBe(70);
  });

  it("changes each age of a unit in the optimized format, as the encyclopedia reads it", () => {
    const [fixed] = applyPatchFixes([raider]);
    const [two, three] = expand(fixed as never);
    expect([two.hitpoints, three.hitpoints]).toEqual([225, 275]);
    expect([two.weapons?.[0].damage, three.weapons?.[0].damage]).toEqual([16, 21]);
  });

  it("keeps a fix to the civilizations it names", () => {
    const [fixed] = applyPatchFixes([grenadier]);
    expect(fixed.variations.map((v) => v.weapons[0].damage)).toEqual([12, 13]);
  });

  it("leaves items without a fix untouched", () => {
    const spear = { id: "spearman", variations: [{ id: "spearman-1" }] };
    expect(applyPatchFixes([spear])[0]).toBe(spear);
  });

  it("names a source for every fix", () => {
    expect(FIXES.length).toBeGreaterThan(0);
    for (const f of FIXES) expect(f.costs ?? f.hitpoints ?? f.damage ?? f.armor).toBeDefined();
  });

  it("applies a civ bonus to that civ only (Templar siege -25 % wood)", () => {
    const mangonel = {
      id: "mangonel",
      civs: ["en", "kt"],
      variations: [
        { id: "mangonel-3", civs: ["en"], costs: { food: 0, wood: 400, gold: 200, stone: 0, total: 600, time: 40 } },
        { id: "mangonel-3", civs: ["kt"], costs: { food: 0, wood: 400, gold: 200, stone: 0, total: 600, time: 40 } },
      ],
    };
    const [out] = applyPatchFixes([mangonel]);
    expect(out.variations[0].costs.wood).toBe(400);
    expect(out.variations[1].costs).toMatchObject({ wood: 300, gold: 200, total: 500 });
  });
});
