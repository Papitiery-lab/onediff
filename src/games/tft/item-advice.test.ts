import { describe, expect, it } from "vitest";
import { championProfile, itemFit } from "./item-advice";

describe("item advice", () => {
  it("reads the profile of a champion from its ability", () => {
    expect(championProfile({ abilityEn: "Deals 300 magic damage (scales with AP)", stats: { damage: 40 }, traits: [] })).toBe("ap");
    expect(championProfile({ abilityEn: "Attacks deal bonus physical damage (scales with AD)", stats: { damage: 70 }, traits: [] })).toBe("ad");
    expect(championProfile({ abilityEn: "Gains a shield and taunts nearby enemies", stats: { hp: 900, damage: 40 }, traits: [] })).toBe("tank");
  });
  it("scores items by fit", () => {
    expect(itemFit("ap", { AP: 55 })).toBeGreaterThan(itemFit("ap", { AD: 0.35 }));
    expect(itemFit("ad", { AD: 0.35 })).toBeGreaterThan(itemFit("ad", { AP: 55 }));
    expect(itemFit("tank", { Armor: 25, MagicResist: 25 })).toBeGreaterThan(itemFit("tank", { AP: 55 }));
  });
});
