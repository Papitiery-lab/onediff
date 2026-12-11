import { describe, expect, it } from "vitest";
import { recap, type RecapSample } from "./recap";

const game = (rating: number | null, eco: number, army: number, result: "win" | "loss" = "win"): RecapSample => ({
  rating,
  result,
  axes: rating === null ? null : [{ key: "economy", value: eco }, { key: "army", value: army }, { key: "raids", value: 60 }],
});

describe("recap", () => {
  it("needs a few rated games", () => {
    expect(recap([game(70, 70, 70), game(null, 0, 0)])).toBeNull();
  });
  it("finds the weakest and strongest axes", () => {
    const r = recap(Array.from({ length: 10 }, () => game(70, 40, 85)))!;
    expect(r.axes.map((a) => a.key)).toEqual(["economy", "raids", "army"]);
    expect(r.weakest).toEqual(["economy", "raids"]);
    expect(r.strongest).toBe("army");
    expect(r.avg).toBe(70);
  });
  it("reads the trend from newest to oldest and splits wins and losses", () => {
    const newest = Array.from({ length: 5 }, () => game(80, 50, 50, "win"));
    const oldest = Array.from({ length: 5 }, () => game(60, 50, 50, "loss"));
    const r = recap([...newest, ...oldest])!;
    expect(r.trend).toBe(20);
    expect(r.inWins).toBe(80);
    expect(r.inLosses).toBe(60);
  });
  it("gives no trend on a short list and ignores unrated games", () => {
    const r = recap([...Array.from({ length: 5 }, () => game(70, 50, 50)), game(null, 0, 0)])!;
    expect(r.trend).toBeNull();
    expect(r.games).toBe(5);
  });
});
