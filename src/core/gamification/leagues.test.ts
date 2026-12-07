import { describe, expect, it } from "vitest";
import { badgeGrants, DIVISION_COINS, TIER_COINS } from "@/core/predictions/scoring";
import { bestStep, parseStep, stepRank } from "./leagues";

describe("leagues", () => {
  it("ranks steps by tier then division", () => {
    expect(stepRank("gold-3")).toBeLessThan(stepRank("platinum-1"));
    expect(stepRank("platinum-1")).toBeLessThan(stepRank("platinum-2"));
    expect(bestStep(["gold-3", null, "platinum-1", "silver-2"])).toBe("platinum-1");
    expect(bestStep([null])).toBeNull();
    expect(parseStep("unranked")).toBeNull();
  });
  it("pays each tier up to the league reached, and each division climbed, once", () => {
    const g = badgeGrants("aoe4", "league:rm_team", "gold-3");
    expect(g.map((x) => x.ref)).toEqual(["aoe4:league:rm_team:bronze", "aoe4:league:rm_team:silver", "aoe4:league:rm_team:gold", "aoe4:league:rm_team:gold:d2", "aoe4:league:rm_team:gold:d3"]);
    expect(g.reduce((n, x) => n + x.amount, 0)).toBe(TIER_COINS.bronze + TIER_COINS.silver + TIER_COINS.gold + 2 * DIVISION_COINS);
    // Not a league: divisions mean nothing.
    expect(badgeGrants("aoe4", "habit:production", "gold-3")).toHaveLength(3);
  });
});
