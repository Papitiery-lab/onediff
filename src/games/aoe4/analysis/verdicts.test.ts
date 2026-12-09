import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summary from "./__fixtures__/game-263845103-summary.json";
import { analyzeGame } from "./aoe4";
import { missedReadings } from "./missed";
import { matchupReport } from "./matchup";
import { topPriorities } from "./priorities";
import { opportunitiesFrom, playerVerdicts } from "./verdicts";

const game = summary as unknown as GameSummary;
const byName = (name: string) => game.players.find((p) => p.name === name)!;

describe("one verdict per player (Martin, 09/12: no duplicate, no contradiction)", () => {
  const verdicts = playerVerdicts(game);
  it("gives every player of the game a Top 3 and strengths", () => {
    expect(verdicts.size).toBe(game.players.length);
    for (const v of verdicts.values()) expect(v.top.length).toBeLessThanOrEqual(3);
  });
  it("gives the viewer exactly the Top 3 of the page", () => {
    const pap = byName("Papitiery");
    const r = analyzeGame(game, Number(pap.profileId))!;
    const page = topPriorities({ summary: game, me: r.player, facts: r.facts, economy: null, ages: [], timings: [], income10: null, phases: [] });
    const mine = playerVerdicts(game, { viewer: { profileId: Number(pap.profileId), economy: null, phases: [], ages: [], timings: [] } }).get(Number(pap.profileId))!;
    expect(mine.top.map((p) => p.id)).toEqual(page.top.map((p) => p.id));
  });
  it("tells the opponents' weak points from the other side, and only theirs", () => {
    const team = Number(byName("Papitiery").team);
    const opp = opportunitiesFrom(verdicts, team);
    const foes = new Set(game.players.filter((p) => Number(p.team) !== team).map((p) => p.name));
    expect(opp.every((o) => foes.has(o.opponent))).toBe(true);
    const expected = [...verdicts.values()].filter((v) => v.team !== team).reduce((n, v) => n + v.top.length, 0);
    expect(opp).toHaveLength(expected);
  });
  it("judges the town center the same way in the Top 3 and in the Economy tab", () => {
    for (const p of game.players) {
      const inTop = verdicts.get(Number(p.profileId))!.top.some((x) => x.id === "idle");
      const reading = missedReadings(game, Number(p.profileId)).find((x) => /Centres?-villes? à l'arrêt/.test(x.title));
      if (inTop) expect(reading?.tone).toBe("bad");
      if (!reading) expect(inTop).toBe(false);
    }
  });
  it("judges villager losses once: no more whole-game villager reading in the Fights tab", () => {
    const r = matchupReport(game, Number(byName("Drumz").profileId))!;
    expect(r.readings.find((x) => x.title === "Villageois perdus sur la partie")).toBeUndefined();
  });
});
