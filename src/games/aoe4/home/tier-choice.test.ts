import { describe, expect, it } from "vitest";
import { DEFAULT_CHOICE, tierChoice, widerRank } from "./tier-choice";

const acc = (modes: Record<string, { rating?: number | null; games_count?: number }>) => ({ modes });

describe("the home tier list follows the player", () => {
  it("shows the team list of a player ranked in team only, at their league", () => {
    // Conqueror in team, no solo rank, a Diamond 1v1 Elo, mostly 2v2.
    const c = tierChoice([acc({ rm_team: { rating: 1429, games_count: 56 }, rm_solo: { rating: null, games_count: 0 }, rm_1v1_elo: { rating: 1213 }, rm_2v2_elo: { rating: 1325, games_count: 407 }, rm_3v3_elo: { rating: 1243, games_count: 293 } })]);
    expect(c).toEqual({ mode: "rm_2v2", rank: "conqueror" });
  });
  it("puts the solo rank first, on the best account", () => {
    expect(tierChoice([acc({ rm_solo: { rating: 950 }, rm_team: { rating: 1500 } }), null, acc({ rm_solo: { rating: 1250 } })])).toEqual({ mode: "rm_solo", rank: "diamond" });
  });
  it("counts team games over every account", () => {
    expect(tierChoice([acc({ rm_team: { rating: 800 }, rm_2v2_elo: { games_count: 10 } }), acc({ rm_4v4_elo: { games_count: 30 } })])).toEqual({ mode: "rm_4v4", rank: "gold" });
  });
  it("falls back on the 1v1 Elo, then on the default", () => {
    expect(tierChoice([acc({ rm_1v1_elo: { rating: 600 } })])).toEqual({ mode: "rm_solo", rank: "silver" });
    expect(tierChoice([])).toEqual(DEFAULT_CHOICE);
    expect(tierChoice([null])).toEqual(DEFAULT_CHOICE);
  });
  it("widens one league at a time", () => {
    expect(widerRank("conqueror")).toBe("diamond");
    expect(widerRank("bronze")).toBeNull();
  });
});
