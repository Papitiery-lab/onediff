import { describe, expect, it } from "vitest";
import { buildingGroup, classGroupLabel, expand, fold, techApplies, unitRole, type RawElement } from "./encyclopedia";

describe("encyclopedia", () => {
  it("sorts units by role", () => {
    expect(unitRole(["infantry", "melee", "light_melee_infantry"])).toBe("infanterie-melee");
    expect(unitRole(["cavalry", "ranged"])).toBe("cavalerie-distance");
    expect(unitRole(["siege", "ranged"])).toBe("siege");
    expect(unitRole(["ship", "ranged"])).toBe("navires");
  });

  it("puts landmarks under the age they lead to", () => {
    expect(buildingGroup({ classes: ["landmark"], displayClasses: ["Age II - Military Landmark"], age: 1 })).toBe("monuments-2");
    expect(buildingGroup({ classes: ["wonder"], displayClasses: ["Wonder"], age: 4 })).toBe("merveilles");
  });

  it("merges shared fields and civilization variants", () => {
    const raw = {
      id: "spearman",
      name: "Spearman",
      civs: ["en", "fr"],
      minAge: 1,
      classes: [],
      displayClasses: [],
      icon: "",
      shared: { "spearman-1": { age: 1, hitpoints: 80 } },
      variations: [
        { id: "spearman-1", civs: ["en"] },
        { id: "spearman-1", civs: ["fr"], hitpoints: 90 },
      ],
    } as unknown as RawElement;
    const vs = expand(raw);
    expect(vs.map((v) => [v.civs[0], v.hitpoints, v.age, v.baseId])).toEqual([
      ["en", 80, 1, "spearman"],
      ["fr", 90, 1, "spearman"],
    ]);
  });

  it("finds the technologies that apply to a unit", () => {
    const t = { targets: { ids: ["archer"], classes: [["cavalry"]] } };
    expect(techApplies(t, "knight", ["cavalry_heavy", "melee"])).toBe(true);
    expect(techApplies(t, "archer", ["infantry"])).toBe(true);
    expect(techApplies(t, "spearman", ["infantry", "melee"])).toBe(false);
  });

  it("writes class groups in French", () => {
    expect(classGroupLabel(["war", "elephant"])).toBe("éléphants de guerre");
    expect(classGroupLabel(["infantry_light", "melee"])).toBe("infanterie légère de mêlée");
    expect(fold("Éléphant")).toBe("elephant");
  });
});
