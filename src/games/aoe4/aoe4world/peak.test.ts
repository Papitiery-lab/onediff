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
