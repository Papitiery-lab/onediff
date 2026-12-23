import { describe, expect, it } from "vitest";
import { civFrom, draftFromBuild, parseImport, toOverlayFile } from "./import";
import { sanitizeDraft } from "./user-builds";

describe("bringing a build into the editor", () => {
  it("names a civilization from a code, a slug or a name", () => {
    expect(civFrom("ENG")).toBe("ENG");
    expect(civFrom("english")).toBe("ENG");
    expect(civFrom("Holy Roman Empire")).toBe("HRE");
    expect(civFrom("Zhu Xi's Legacy")).toBe("ZXL");
    expect(civFrom("Martians")).toBe("");
  });

  it("reads an overlay export", () => {
    const d = parseImport(JSON.stringify({
      civilization: "English", name: "Longbow rush", author: "x",
      build_order: [
        { population_count: 7, villager_count: 6, age: 1, time: "0:00", resources: { food: 6, wood: 0, gold: 0, stone: 0 }, notes: ["6 to @resource/sheep.png@", "Build a @building_economy/house.png@"] },
        { population_count: -1, villager_count: 18, age: 2, time: "4:00", resources: { food: 10, wood: 8, gold: 0, stone: 0 }, notes: ["@unit_ranged/longbowman-2.png@ non-stop"] },
      ],
    }));
    expect(d?.civ).toBe("ENG");
    expect(d?.steps).toHaveLength(2);
    expect(d?.steps[0]).toMatchObject({ age: 1, time: "0:00", villagers: "6", food: "6", wood: "", text: "6 to sheep\nBuild a house" });
    expect(d?.steps[1].text).toBe("longbowman non-stop");
    // What comes out is a build the server accepts.
    expect(sanitizeDraft(d)?.steps).toHaveLength(2);
  });

  it("reads an aoe4guides build, icons as words and notes as lines", () => {
    const d = parseImport(JSON.stringify({
      title: "Fast Castle", civ: "FRE", strategy: "Fast Castle",
      steps: [
        { type: "age", age: 1, steps: [{ time: "0:00", villagers: "6", food: "6", description: 'Send to <img src="/assets/x/sheep.png" title="Sheep" class="icon" /><br>then house' }] },
        { type: "ageUp", age: 1, steps: [{ gameplan: "Scout the enemy" }] },
      ],
    }));
    expect(d?.strategy).toBe("Fast Castle");
    expect(d?.steps[0].text).toContain("Sheep");
    expect(d?.steps[0].text).not.toContain("<");
    expect(d?.steps[1]).toMatchObject({ age: 1, text: "Scout the enemy" });
  });

  it("reads back what the editor exports, and refuses the rest", () => {
    const draft = { title: "T", civ: "RUS", strategy: "", description: "", video: "", steps: [{ age: 2, time: "5:10", villagers: "20", food: "8", wood: "8", gold: "4", stone: "", text: "Knights" }] };
    expect(parseImport(JSON.stringify(draft))).toEqual(draft);
    const file = toOverlayFile(draft, "Rus");
    expect(parseImport(JSON.stringify(file))?.steps[0]).toMatchObject({ age: 2, time: "5:10", villagers: "20", gold: "4", stone: "", text: "Knights" });
    expect(parseImport("not json")).toBeNull();
    expect(parseImport("[1,2]")).toBeNull();
    expect(parseImport(JSON.stringify({ title: "x", steps: [] }))).toBeNull();
  });

  it("copies a build into editor lines", () => {
    const d = draftFromBuild({ title: "A", civ: "MON", steps: [{ type: "age", age: 2, steps: [{ time: "4:05", villagers: "19", description: "Stable" }] }] });
    expect(d.steps).toEqual([{ age: 2, time: "4:05", villagers: "19", food: "", wood: "", gold: "", stone: "", text: "Stable" }]);
  });
});
