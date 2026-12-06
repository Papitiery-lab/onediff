import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summary from "./__fixtures__/game-263557723-summary.json";
import { gameVerdict, scoreAt } from "./verdict";
import { villagerTimeline } from "./villagers";

const s = summary as unknown as GameSummary;
const me = s.players.find((p) => p.name === "Papitiery")!;

describe("why the game was lost, age by age", () => {
  const v = gameVerdict(s, Number(me.profileId), [{ opponent: "FEDA", title: "Féodal en retard", detail: "" }])!;

  it("reads a loss from a team of two", () => {
    expect(v.won).toBe(false);
    expect(v.solo).toBe(false);
  });

  it("has one line per age reached, Feudal first", () => {
    expect(v.ages.map((a) => a.age)).toEqual(["Féodal", "Château"]);
    for (const a of v.ages) expect(a.detail).toMatch(/Écart de score/);
  });

  it("marks at most one age as the one where the game was lost", () => {
    expect(v.ages.filter((a) => a.tone === "lost").length).toBeLessThanOrEqual(1);
    expect(v.ages.some((a) => a.tone === "won")).toBe(false);
  });

  it("turns opponents' mistakes into tags", () => {
    expect(v.exploit).toEqual(["FEDA : féodal en retard"]);
  });

  it("reads the score curve at a time", () => {
    expect(scoreAt(me, 0)).toBe(0);
    expect(scoreAt(me, 10_000)).toBe(me.resources.timestamps.length ? (me.resources as unknown as { total: number[] }).total.at(-1) : 0);
  });

  it("returns nothing for someone who did not play", () => {
    expect(gameVerdict(s, 1, [])).toBeNull();
  });
});

describe("villager strip", () => {
  const t = villagerTimeline(me, s.duration);

  it("covers the whole game in cells", () => {
    expect(t.cells.length * t.cellSeconds).toBeGreaterThanOrEqual(s.duration);
    expect(t.cells.length).toBeLessThanOrEqual(61);
  });

  it("reads the villager strip of a Jin player who never stopped", () => {
    // 17 mounted villagers (35 s each) then 8 villagers by 12:46: the town center never stopped
    // (counted at 20 s each, this used to read as several villagers missing).
    expect(t.trained).toBe(25);
    expect(t.missing).toBeLessThan(3);
    expect(t.missingAt).toBeLessThanOrEqual(t.horizon);
    for (const st of t.stops) expect(st.to - st.from).toBeGreaterThan(35);
    expect(t.cells.at(-1)).toBe("after");
  });
});
