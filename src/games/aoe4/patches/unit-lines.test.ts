import { describe, expect, it } from "vitest";
import { unitPatchLines, type PatchNotes } from "./parse";

const patch = (title: string, general: PatchNotes["general"], civs: PatchNotes["civs"] = []): PatchNotes => ({ title, date: "2026-12-01", officialUrl: null, general, civs });

describe("patch lines of one unit", () => {
  it("finds lines naming the unit, plurals and headers included", () => {
    const p = patch("Patch 17.2", [
      { text: "Spearmen cost reduced from 60 to 55 food.", effect: "buff", sub: false },
      { text: "Horseman:", effect: "change", sub: false, header: true },
      { text: "Hitpoints increased from 125 to 130.", effect: "buff", sub: true },
      { text: "Archers range unchanged.", effect: "change", sub: false },
    ], [{ civs: ["french"], verdict: "nerf", lines: [{ text: "Royal Knight charge damage reduced.", effect: "nerf", sub: false }] }]);
    expect(unitPatchLines(["Spearman"], [p]).map((l) => l.text)).toEqual(["Spearmen cost reduced from 60 to 55 food."]);
    expect(unitPatchLines(["Horseman"], [p]).map((l) => l.text)).toEqual(["Hitpoints increased from 125 to 130."]);
    expect(unitPatchLines(["Knight"], [p], 8, ["Royal Knight"])).toEqual([]);
    expect(unitPatchLines(["Royal Knight"], [p])[0].civs).toEqual(["french"]);
  });
});
