import { describe, expect, it } from "vitest";
import { dataKey, fandomTitle, iconKey, label, resolve, UNRESOLVED } from "./names";

describe("names", () => {
  it("gives the official French name and the English one", () => {
    expect(label("horseman")).toBe("Cavalier");
    expect(label("man_at_arms")).toBe("Homme d'armes");
    expect(label("horseman", "en")).toBe("Horseman");
  });

  it("reads icon keys that differ from data.aoe4world", () => {
    expect(resolve("gristmill", { type: "Building" })?.key).toBe("mill");
    expect(resolve("palisade_wall", { civ: "english", type: "Building" })?.key).toBe("palisade");
    expect(resolve("volva", { type: "Unit" })?.key).toBe("volur");
    expect(resolve("ghillie", { type: "Unit" })?.key).toBe("scout");
  });

  it("maps the Jin horse archer to the Mohe Tribesman, both ways", () => {
    expect(dataKey("horse_archer", "jin_dynasty")).toBe("mohe_tribesman");
    expect(dataKey("horse_archer", "jin")).toBe("mohe_tribesman");
    expect(dataKey("horse_archer", "mongols")).toBe("horse_archer");
    expect(iconKey("mohe_tribesman", "jin_dynasty")).toBe("horse_archer");
    expect(iconKey("horseman", "jin_dynasty")).toBe("horseman");
  });

  it("tells apart numbered technologies through the full icon", () => {
    const icon = "icons/races/common/upgrades/wood_gather_1";
    expect(resolve("wood_gather", { icon, type: "Upgrade" })?.key).toBe("double_broadax");
  });

  it("falls back to a readable name for unknown keys", () => {
    expect(label("some_new_unit")).toBe("Some new unit");
    expect(fandomTitle("spearman")).toBe("Spearman");
    expect(Array.isArray(UNRESOLVED)).toBe(true);
  });
});
