import { describe, expect, it } from "vitest";
import { levelAtRating, peakRating } from "./stats";

describe("peak rank", () => {
  it("takes the best of the recorded maximum, the rating and past seasons", () => {
    expect(peakRating({ rating: 1200, max_rating: 1500, previous_seasons: [{ rating: 1650 }, { rating: 900 }] })).toBe(1650);
    expect(peakRating({ rating: 1100 })).toBe(1100);
  });
  it("is null without any rating", () => {
    expect(peakRating(undefined)).toBeNull();
    expect(peakRating({})).toBeNull();
  });
  it("maps a rating to its division", () => {
    expect(levelAtRating(2200)).toMatch(/^conqueror/);
    expect(levelAtRating(null)).toBeNull();
  });
});

import { bestPastSeason } from "./stats";
describe("bestPastSeason", () => {
  it("picks the past season with the highest final rating among ranked seasons", () => {
    const s = [
      { season: 12, rating: 1251, rank_level: "diamond_1", games_count: 10 },
      { season: 13, rating: 1331, rank_level: "diamond_2", games_count: 20 },
      { season: 14, rating: 1500, rank_level: "unranked", games_count: 0 },
    ];
    expect(bestPastSeason(s)?.season).toBe(13);
    expect(bestPastSeason(undefined)).toBeUndefined();
  });
});
