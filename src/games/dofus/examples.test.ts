import { describe, expect, it } from "vitest";
import starters from "./data/starters.json";
import { exampleOf, KINDS, LEVELS, sampleFor } from "./examples";
import type { GalleryBuild } from "./gallery";

const OURS = starters as unknown as GalleryBuild[];
const CAPS = ["str", "int", "cha", "agi"] as const;

describe("examples of 1DIFF", () => {
  it("reaches every example by its kind, element and level", () => {
    const seen = new Set(["sacrieur", "iop"].flatMap((c) => KINDS.flatMap((k) => CAPS.flatMap((e) => LEVELS.map((l) => exampleOf(OURS, c, k, e, l)?.id)))));
    expect(OURS.filter((b) => !seen.has(b.id)).map((b) => b.id)).toEqual([]);
  });
  it("puts the one made for the class first, and never shows one of another class", () => {
    expect(exampleOf(OURS, "sacrieur", "tank", "agi", 200)?.cls).toBe("sacrieur");
    expect(exampleOf(OURS, "iop", "tank", "agi", 200)?.id).toBe("o-tank-agi-200");
    expect(sampleFor(OURS, "iop", "agi")?.cls).toBeFalsy();
  });
});
