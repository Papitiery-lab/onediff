import { describe, expect, it } from "vitest";
import type { BuildOrder } from "@/games/aoe4/aoe4guides/types";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import build from "@/games/aoe4/aoe4guides/__fixtures__/build-knight-rush.json";
import summary from "./__fixtures__/game-263557723-summary.json";
import { compareToBuild, referenceCheckpoints, stepVillagers } from "./build-compare";

const game = summary as unknown as GameSummary;
const ref = build as unknown as BuildOrder;
const me = game.players.find((p) => p.name === "Papitiery")!;

describe("stepVillagers", () => {
  it("sums workers per task when no total is given", () => {
    expect(stepVillagers({ food: "7+", gold: "1", builders: "2" })).toBe(10);
    expect(stepVillagers({ villagers: "12", food: "6" })).toBe(12);
    expect(stepVillagers({ wood: "+" })).toBe(0);
  });
});

describe("referenceCheckpoints", () => {
  const points = referenceCheckpoints(ref);
  it("keeps time order and never loses villagers", () => {
    for (let i = 1; i < points.length; i++) {
      expect(points[i].t).toBeGreaterThanOrEqual(points[i - 1].t);
      expect(points[i].villagers).toBeGreaterThanOrEqual(points[i - 1].villagers);
    }
  });
  it("keeps the author's times and estimates the others", () => {
    expect(points.find((p) => p.t === 190 && !p.estimated)).toBeDefined();
    expect(points.some((p) => p.estimated)).toBe(true);
  });
});

describe("compareToBuild", () => {
  const c = compareToBuild(me, ref, game.duration)!;
  it("compares minute by minute and the age-up time", () => {
    expect(c.minutes[0]).toMatchObject({ minute: 1 });
    expect(c.minutes.every((m) => m.diff === m.mine - m.reference)).toBe(true);
    // Feudal at 4:05 against 3:10 in the build.
    expect(c.ages[0]).toMatchObject({ age: 2, reference: 190, mine: 245, diff: 55 });
    expect(c.verdict).toMatch(/^Féodal 0:55 plus tard que le build/);
  });
});
