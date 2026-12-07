import { describe, expect, it } from "vitest";
import type { Player } from "@/games/aoe4/aoe4world/types";
import { aoe4LeagueStep, ladderPeak, leagueSteps } from "./leagues";

const player = (solo?: string, past: string[] = [], team?: string) =>
  ({ modes: { rm_solo: solo || past.length ? { rank_level: solo, games_count: 1, wins_count: 0, losses_count: 0, previous_seasons: past.map((r) => ({ season: 1, rank_level: r, games_count: 1, wins_count: 0, losses_count: 0 })) } : undefined, rm_team: team ? { rank_level: team, games_count: 1, wins_count: 0, losses_count: 0 } : undefined } }) as unknown as Player;

describe("aoe4 leagues", () => {
  it("reads rank levels", () => {
    expect(aoe4LeagueStep("platinum_3")).toBe("platinum-3");
    expect(aoe4LeagueStep("conqueror_1")).toBe("conqueror-1");
    expect(aoe4LeagueStep("unranked")).toBeNull();
    expect(aoe4LeagueStep(null)).toBeNull();
  });
  it("keeps the best league over accounts and seasons", () => {
    const a = player("gold_2", ["diamond_1"]);
    const b = player("platinum_1");
    expect(ladderPeak([a, b], "rm_solo")).toBe("diamond-1");
    expect(ladderPeak([null, b], "rm_solo")).toBe("platinum-1");
    expect(ladderPeak([b], "rm_team")).toBeNull();
  });
  it("lists only ladders ever ranked", () => {
    expect(Object.fromEntries(leagueSteps([player("gold_2", [], "platinum_3")]))).toEqual({ "league:rm_solo": "gold-2", "league:rm_team": "platinum-3" });
    expect(leagueSteps([player()]).size).toBe(0);
  });
});
