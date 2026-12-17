import { describe, expect, it } from "vitest";
import { clip, costText, civText, entrySeo } from "./entry-seo";
import type { Entry } from "./catalog";

const unit = {
  id: "spearman", name: "Lancier", civs: ["en", "fr"], unique: false, minAge: 1, icon: "", producedBy: [],
  stages: [{ id: "spearman-1", name: "Lancier", age: 1, icon: "", costs: { food: 60, wood: 20, gold: 0, stone: 0, total: 80, popcap: 1, time: 15 }, hitpoints: 80, weapons: [], armor: [] }],
} as Entry;

describe("encyclopedia snippets", () => {
  it("leads a unit with its cost, hit points and counters", () => {
    const fr = entrySeo("unites", unit, "Lancier", "fr", { beats: [{ name: "Chevalier" }, { name: "Cavalier" }, { name: "X" }], loses: [{ name: "Archer" }] });
    expect(fr.title).toBe("Lancier AoE IV : contres, coût et stats");
    expect(fr.description).toBe("Lancier (60 nourriture + 20 bois, 80 PV) : Fort contre Chevalier et Cavalier, contré par Archer. Stats par âge, améliorations, 2 civs.");
    const en = entrySeo("unites", unit, "Spearman", "en", null);
    expect(en.description).toBe("Spearman (60 food + 20 wood, 80 HP): Stats by age, upgrades, 2 civs.");
  });
  it("keeps every description under 156 characters", () => {
    const long = { ...unit, description: "a ".repeat(200) + "." } as Entry;
    expect(entrySeo("batiments", long, "Maison", "fr").description.length).toBeLessThanOrEqual(155);
    expect(clip("mot ".repeat(80)).endsWith("…")).toBe(true);
  });
  it("names the civs", () => {
    expect(civText(["mo"], "fr")).toMatch(/^unique : /);
    expect(costText(undefined, "fr")).toBeNull();
  });
});
