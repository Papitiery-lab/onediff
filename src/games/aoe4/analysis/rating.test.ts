import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summary from "./__fixtures__/game-263557723-summary.json";
import { oneDiffRating, oneDiffRatings, pressureScore, ratingTone } from "./rating";

const s = summary as unknown as GameSummary;

describe("1DIFF rating", () => {
  const all = oneDiffRatings(s);

  it("rates every player out of 100 on six axes", () => {
    expect(all).toHaveLength(4);
    for (const r of all) {
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(100);
      expect(r.axes.map((a) => a.key)).toEqual(["economy", "production", "army", "raids", "counters", "objectives"]);
    }
  });

  it("flags games under 6 minutes as too short to be rated", () => {
    expect(all.every((r) => !r.short)).toBe(true);
    const quick = { ...s, duration: 5 * 60 + 59 } as GameSummary;
    expect(oneDiffRatings(quick).every((r) => r.short)).toBe(true);
    expect(oneDiffRatings({ ...s, duration: 6 * 60 } as GameSummary).every((r) => !r.short)).toBe(true);
  });

  it("leaves the counters axis out without compositions", () => {
    const me = oneDiffRating(s, 8916202)!;
    expect(me.axes.find((a) => a.key === "counters")!.value).toBeNull();
    const known = me.axes.filter((a) => a.value !== null).map((a) => a.value as number);
    expect(me.score).toBe(Math.round(known.reduce((a, b) => a + b, 0) / known.length));
  });

  it("shows the counters axis but leaves it out of the mark", () => {
    const counters = [{ phase: "castle", sides: [{ players: [{ name: all[0].name, score: 2 }] }] }] as never;
    const withCounters = oneDiffRatings(s, counters)[0];
    expect(withCounters.axes.find((a) => a.key === "counters")!.value).toBe(100);
    expect(withCounters.score).toBe(all[0].score);
  });

  it("lets early pressure stand in for a paused economy, only when it did damage", () => {
    expect(pressureScore(30, 20)).toBe(100);
    expect(pressureScore(20, 20)).toBe(50);
    expect(pressureScore(7, 2)).toBe(0);
  });

  it("centres the economy on the lobby", () => {
    const eco = all.map((r) => r.axes[0].value as number);
    expect(Math.min(...eco)).toBeLessThanOrEqual(50);
    expect(Math.max(...eco)).toBeGreaterThanOrEqual(50);
  });

  it("colours the mark like the mockup", () => {
    expect([ratingTone(60), ratingTone(59), ratingTone(40), ratingTone(39)]).toEqual(["good", "mid", "mid", "low"]);
  });
});

import { ageObjectives } from "./rating";

describe("ages in the 1DIFF rating (never a penalty, by civilization)", () => {
  it("rewards an age ahead of the civ's median and leaves a late one out", () => {
    // Jeanne d'Arc: median Feudal 4:35, Castle 14:53.
    expect(ageObjectives("jeanne_darc", { feudalAt: 185, castleAt: null, imperialAt: null })).toBe(100);
    expect(ageObjectives("jeanne_darc", { feudalAt: 270, castleAt: 1280, imperialAt: null })).toBeGreaterThan(50);
    expect(ageObjectives("jeanne_darc", { feudalAt: 400, castleAt: 1280, imperialAt: null })).toBeNull();
    // A 9:20 Castle is about par for the HRE (median 8:59), and early for the French (14:51).
    expect(ageObjectives("holy_roman_empire", { feudalAt: null, castleAt: 560, imperialAt: null })).toBeLessThan(ageObjectives("french", { feudalAt: null, castleAt: 560, imperialAt: null })!);
  });
});
