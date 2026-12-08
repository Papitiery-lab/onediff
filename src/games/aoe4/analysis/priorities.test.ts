import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summary from "./__fixtures__/game-263845103-summary.json";
import { analyzeGame } from "./aoe4";
import { MIN_IMPACT, topPriorities } from "./priorities";

const game = summary as unknown as GameSummary;
const r = analyzeGame(game, 8916202)!;
const run = (facts = r.facts) => topPriorities({ summary: game, me: r.player, facts, economy: null, ages: [], timings: [], income10: 700 });

describe("topPriorities", () => {
  it("keeps at most 3 priorities, all above the minimum impact, biggest first", () => {
    const { top } = run();
    expect(top.length).toBeLessThanOrEqual(3);
    top.forEach((p) => expect(p.impact).toBeGreaterThanOrEqual(MIN_IMPACT));
    expect([...top].sort((a, b) => b.impact - a.impact)).toEqual(top);
  });
  it("shows nothing on a well-played game: no bank over the site's mark, no idle town center", () => {
    const calm = { ...r.facts, averageBank: 200 };
    const { top } = topPriorities({ summary: game, me: { ...r.player, buildOrder: [] }, facts: calm, economy: null, ages: [], timings: [], income10: 700 });
    expect(top).toEqual([]);
  });
  it("ignores a Feudal delay too small to matter", () => {
    const { top } = topPriorities({ summary: game, me: { ...r.player, buildOrder: [] }, facts: { ...r.facts, averageBank: 0 }, economy: null, ages: [{ age: "feudal", mine: 300, average: 285, diff: 15 }], timings: [], income10: 700 });
    expect(top.find((p) => p.id === "feudal")).toBeUndefined();
  });
  it("never blames the town centers of Jin or Order of the Dragon, who stop villagers early on purpose", () => {
    for (const civilization of ["jin_dynasty", "order_of_the_dragon"]) {
      const { top } = topPriorities({ summary: game, me: { ...r.player, civilization }, facts: { ...r.facts, averageBank: 0 }, economy: null, ages: [], timings: [], income10: 700 });
      expect(top.find((p) => p.id === "idle")).toBeUndefined();
    }
  });
});
