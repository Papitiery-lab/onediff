import { describe, expect, it } from "vitest";
import { bracketLabel, bracketsFor, rankLevelLabel, tierList, tierOf } from "./stats";

describe("tierOf", () => {
  it("puts clear winners in S and clear losers in D", () => {
    expect(tierOf(57.3)).toBe("S");
    expect(tierOf(53)).toBe("S");
    expect(tierOf(52.9)).toBe("A");
    expect(tierOf(50)).toBe("B");
    expect(tierOf(47.5)).toBe("C");
    expect(tierOf(44)).toBe("D");
  });
});

describe("tierList", () => {
  it("sorts by win rate and leaves out civs with too few games", () => {
    const { tiers, tooFew } = tierList([
      { civilization: "rus", win_rate: 50, games_count: 1000 },
      { civilization: "vikings", win_rate: 57, games_count: 5000 },
      { civilization: "malians", win_rate: 60, games_count: 50 },
      { civilization: "french", win_rate: 54, games_count: 3000 },
    ]);
    expect(tiers[0].civs.map((c) => c.civilization)).toEqual(["vikings", "french"]);
    expect(tiers[2].civs.map((c) => c.civilization)).toEqual(["rus"]);
    expect(tooFew.map((c) => c.civilization)).toEqual(["malians"]);
  });
});

describe("labels", () => {
  it("formats rank levels and Elo brackets in French", () => {
    expect(rankLevelLabel("conqueror_3")).toBe("Conquérant III");
    expect(rankLevelLabel("gold_1")).toBe("Or I");
    expect(rankLevelLabel(null)).toBeNull();
    expect(bracketLabel(">1400")).toBe("plus de 1400");
    expect(bracketLabel("1000-1199")).toBe("1000–1199");
  });
  it("offers quick-match brackets for quick-match modes", () => {
    expect(bracketsFor("qm_2v2")).toContain("1100-1199");
    expect(bracketsFor("rm_solo")).toContain("1200-1399");
  });
});
