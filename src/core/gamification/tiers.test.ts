import { describe, expect, it } from "vitest";
import { metalLadder, stepLabel, tierFor } from "./tiers";

const ladder = metalLadder([10, 25, 50, 100, 250, 500], 500);

describe("tierFor", () => {
  it("starts on the way to bronze", () => {
    const p = tierFor(ladder, 3);
    expect(p.tier).toBeNull();
    expect([p.from, p.to, p.next.key]).toEqual([0, 10, "bronze"]);
  });
  it("reaches a tier exactly on its threshold", () => {
    const p = tierFor(ladder, 50);
    expect(p.tier?.key).toBe("gold");
    expect([p.from, p.to, p.next.key]).toEqual([50, 100, "platinum"]);
  });
  it("never ends past conqueror", () => {
    expect(tierFor(ladder, 499).next.key).toBe("conqueror");
    const p = tierFor(ladder, 1200);
    expect([p.tier?.key, p.level, p.from, p.to]).toEqual(["conqueror", 2, 1000, 1500]);
    expect(stepLabel(ladder, p.next.key, p.next.level)).toBe("Conquérant III");
    expect(stepLabel(ladder, "gold", 1, "en")).toBe("Gold");
  });
});
