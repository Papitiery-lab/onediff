import { describe, expect, it } from "vitest";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { impactPoints, mvp, timeWeight } from "./mvp";

const empty = { timestamps: [], food: [], gold: [], stone: [], wood: [] };
const unit = (icon: string, finished: number[], destroyed: number[] = []) => ({ id: icon, icon, type: "Unit", finished, constructed: [], destroyed });
const player = (over: Partial<SummaryPlayer>): SummaryPlayer => ({
  profileId: 1,
  name: "x",
  civilization: "english",
  team: 0,
  apm: 0,
  result: "win",
  _stats: {},
  actions: {},
  scores: { total: 0, military: 0, economy: 0, technology: 0, society: 0 },
  totalResourcesGathered: { total: 0 },
  totalResourcesSpent: {},
  resources: empty,
  buildOrder: [],
  ...over,
});

// A 2v2: the raider kills 10 villagers at 6:00 with 10 horsemen; the boomer gathers 50 % more and fights nobody.
const game = {
  gameId: 1,
  winReason: "",
  mapName: "",
  leaderboard: "rm_2v2",
  duration: 1500,
  players: [
    player({ profileId: 1, name: "raider", _stats: { sqkill: 10 }, totalResourcesGathered: { total: 8000 }, buildOrder: [unit("icons/races/common/units/horseman_1", Array(10).fill(240))] }),
    player({ profileId: 2, name: "boomer", _stats: { sqkill: 0 }, totalResourcesGathered: { total: 12000 } }),
    player({ profileId: 3, name: "victim", team: 1, result: "loss", _stats: { sqlost: 10 }, buildOrder: [unit("icons/races/common/units/villager", Array(30).fill(30), Array(10).fill(360))] }),
    player({ profileId: 4, name: "other", team: 1, result: "loss" }),
  ],
} as unknown as GameSummary;

describe("impact points", () => {
  it("counts the value destroyed, weighted by time, plus a small part of the gathering", () => {
    const raider = impactPoints(game).find((x) => x.name === "raider")!;
    expect(raider.villagersKilled).toBe(10);
    expect(raider.killedValue).toBe(500); // 10 kills × 50 (a villager, no cost table)
    // 500 × 1.775 (6:00) / 100 + 8000 / 1000
    expect(raider.points).toBe(Math.round(8.875 + 8));
  });

  it("gives the same damage less weight later in the game", () => {
    const late = { ...game, players: game.players.map((p) => (p.profileId === 3 ? player({ ...p, buildOrder: [unit("icons/races/common/units/villager", Array(30).fill(30), Array(10).fill(2000))] }) : p)) } as unknown as GameSummary;
    expect(impactPoints(late).find((x) => x.name === "raider")!.points).toBeLessThan(impactPoints(game).find((x) => x.name === "raider")!.points);
  });

  it("counts early pressure (before 14:00) for the aggressor title", () => {
    expect(impactPoints(game).find((x) => x.name === "raider")!.pressure).toBe(20);
  });

  it("makes the early raider MVP over a boomer who only gathered more", () => {
    expect(mvp(game)!.name).toBe("raider");
  });

  it("gives each player's share of the team's impact", () => {
    const all = impactPoints(game);
    const team = all.filter((x) => x.team === 0);
    expect(team.reduce((n, x) => n + x.teamShare, 0)).toBeCloseTo(1);
    expect(all.find((x) => x.name === "raider")!.teamShare).toBeGreaterThan(0.5);
  });

  it("fades smoothly from ×2 at 0:00 to ×0.5 at 40:00", () => {
    expect(timeWeight(0)).toBe(2);
    expect(timeWeight(1200)).toBeCloseTo(1.25);
    expect(timeWeight(2400)).toBeCloseTo(0.5);
    expect(timeWeight(4000)).toBe(0.5);
  });
});
