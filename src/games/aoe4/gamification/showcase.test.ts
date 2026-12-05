import { describe, expect, it } from "vitest";
import { pickShowcase, tierScore, type ShowcaseItem } from "./showcase";
import { MASTERY_LADDER } from "./mastery";
import { tierFor } from "@/core/gamification/tiers";

const item = (id: string, score: number, glyph: string | null = id): ShowcaseItem => ({ id, glyph, tier: null, level: 1, name: id, step: null, score });

describe("showcase", () => {
  it("scores tiers and repeated conqueror levels", () => {
    expect(tierScore(tierFor(MASTERY_LADDER, 5))).toBe(0);
    expect(tierScore(tierFor(MASTERY_LADDER, 60))).toBe(30);
    expect(tierScore(tierFor(MASTERY_LADDER, 1100))).toBe(70);
  });
  it("keeps the best, at most two masteries, nothing unearned", () => {
    const picked = pickShowcase([
      item("m1", 60, null),
      item("m2", 59, null),
      item("m3", 58, null),
      item("cav", 40),
      item("killer", 45),
      item("none", 0),
    ]);
    expect(picked.map((i) => i.id)).toEqual(["m1", "m2", "killer", "cav"]);
  });
});
