import { describe, expect, it } from "vitest";
import { bracketLabel, bracketsFor, levelFilter, rankLevelLabel, tierList, tierOf } from "./stats";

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

describe("levelFilter", () => {
  it("filters ranked modes by league, with the rating range aoe4world gives it", () => {
    expect(levelFilter("rm_solo", { rang: "gold" })).toMatchObject({ param: "rang", value: "gold", rating: "700-999", ranks: true });
    expect(levelFilter("rm_2v2", { rang: "conqueror" }).rating).toBe(">1400");
    expect(levelFilter("rm_solo", {}).value).toBeUndefined();
  });
  it("reads older Elo links as leagues", () => {
    expect(levelFilter("rm_solo", { elo: "1000-1199" }).value).toBe("platinum");
    expect(levelFilter("rm_solo", { elo: ">1700" }).value).toBe("conqueror");
  });
  it("keeps Elo brackets in quick match, which has no leagues", () => {
    expect(levelFilter("qm_1v1", { rang: "gold", elo: "900-999" })).toMatchObject({ param: "elo", value: "900-999", ranks: false });
  });
});

import { cumulativeFilter, mergeCivStats } from "./stats";

describe("cumulative tier list levels", () => {
  it("reads 'platinum and above' as one open range, silver as two added up, bronze as everyone", () => {
    expect(cumulativeFilter("rm_solo", { rang: "platinum" }).ratings).toEqual([">1000"]);
    expect(cumulativeFilter("rm_solo", { rang: "silver" }).ratings).toEqual(["500-699", ">700"]);
    expect(cumulativeFilter("rm_solo", {}).ratings).toEqual([undefined]);
    expect(cumulativeFilter("rm_solo", { rang: "bronze" }).value).toBeUndefined();
  });
  it("adds civilization stats, weighting rates by games", () => {
    const merged = mergeCivStats([
      [{ civilization: "french", win_rate: 50, pick_rate: 10, games_count: 100 }],
      [{ civilization: "french", win_rate: 60, pick_rate: 10, games_count: 300 }],
    ]);
    expect(merged[0].games_count).toBe(400);
    expect(merged[0].win_rate).toBeCloseTo(57.5);
  });
});

describe("rank filters, and above (Martin, 14/12)", () => {
  it("reads every level as cumulative, Conqueror IV alone, Bronze + by default", async () => {
    const { plusLevel, PLUS_RATINGS, plusLabel, cumulativeFilter } = await import("./stats");
    expect(plusLevel(undefined)).toBe("bronze");
    expect(plusLevel("nope")).toBe("bronze");
    expect(PLUS_RATINGS.bronze).toEqual([undefined]);
    expect(PLUS_RATINGS.silver).toEqual(["500-699", ">700"]);
    expect(PLUS_RATINGS.conqueror).toEqual([">1400"]);
    expect(PLUS_RATINGS.conqueror4).toEqual([">1700"]);
    expect(plusLabel("gold", "fr")).toBe("Or +");
    expect(plusLabel("conqueror4", "fr")).toBe("Conquérant IV");
    expect(cumulativeFilter("rm_solo", { rang: "bronze" }).value).toBeUndefined();
    expect(cumulativeFilter("rm_solo", { rang: "conqueror4" }).ratings).toEqual([">1700"]);
  });
  it("adds up matchups of several ranges by games", async () => {
    const { mergeMatchups } = await import("../tools/matchups");
    const m = (wins: number, games: number) => ({ civilization: "english", other_civilization: "french", win_rate: (wins / games) * 100, win_count: wins, games_count: games, duration_median: 1200 });
    const [r] = mergeMatchups([[m(60, 100)], [m(20, 100)]]);
    expect(r.games_count).toBe(200);
    expect(r.win_rate).toBeCloseTo(40);
  });
});
