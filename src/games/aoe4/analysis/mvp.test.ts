import { describe, expect, it } from "vitest";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { buildingWeight, impactPoints, mvp, villagerWeight } from "./mvp";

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

// A 2v2: the raider kills 10 villagers at 6:00 with 10 horsemen; the boomer gathers twice as much.
const game = {
  gameId: 1,
  winReason: "",
  mapName: "",
  leaderboard: "rm_2v2",
  duration: 1500,
  players: [
    player({ profileId: 1, name: "raider", _stats: { sqkill: 5 }, totalResourcesGathered: { total: 8000 }, buildOrder: [unit("icons/races/common/units/horseman_1", Array(10).fill(240))] }),
    player({ profileId: 2, name: "boomer", _stats: { sqkill: 5 }, totalResourcesGathered: { total: 20000 } }),
    player({ profileId: 3, name: "victim", team: 1, result: "loss", buildOrder: [unit("icons/races/common/units/villager", Array(30).fill(30), Array(10).fill(360))] }),
    player({ profileId: 4, name: "other", team: 1, result: "loss" }),
  ],
} as unknown as GameSummary;

describe("impact points", () => {
  it("credits enemy villager deaths to the player whose army was there, double before 10:00", () => {
    const raider = impactPoints(game).find((x) => x.name === "raider")!;
    expect(raider.villagersKilled).toBe(10);
    // 10 villagers: 4 points each for the first 10 weighted (10 early ones count 20, so 10 × 4 + 10 × 2), + 5 kills + 8000 / 200
    expect(raider.points).toBe(40 + 20 + 5 + 40);
  });

  it("smooths villagers killed: 4 points up to 10, 2 after", () => {
    const g = { ...game, players: game.players.map((p) => (p.profileId === 3 ? player({ ...p, buildOrder: [unit("icons/races/common/units/villager", Array(40).fill(30), Array(30).fill(1200))] }) : p)) } as unknown as GameSummary;
    const r = impactPoints(g).find((x) => x.name === "raider")!;
    expect(r.villagersKilled).toBe(30);
    // 30 weighted villagers (late, weight 1): 10 × 4 + 20 × 2 = 80, not 120
    expect(r.points).toBe(80 + 5 + 40);
  });

  it("counts early pressure (before 14:00) for the aggressor title", () => {
    const r = impactPoints(game).find((x) => x.name === "raider")!;
    expect(r.pressure).toBe(20);
  });

  it("makes the early raider MVP over a boomer with far more resources", () => {
    expect(mvp(game)!.name).toBe("raider");
  });

  it("takes away points for villagers lost", () => {
    expect(impactPoints(game).find((x) => x.name === "victim")!.points).toBe(-20);
  });

  it("lets the value of a villager fade after 20:00, down to a quarter at 40:00", () => {
    expect(villagerWeight(600)).toBe(1);
    expect(villagerWeight(1200)).toBe(1);
    expect(villagerWeight(1800)).toBeCloseTo(0.75);
    expect(villagerWeight(2400)).toBeCloseTo(0.5);
    expect(villagerWeight(4000)).toBeCloseTo(0.5);
  });
});

describe("buildingWeight", () => {
  it("is full until 12:00, half until 20:00, then fades to a quarter", () => {
    expect(buildingWeight(600)).toBe(1);
    expect(buildingWeight(720)).toBe(1);
    expect(buildingWeight(900)).toBe(0.5);
    expect(buildingWeight(1800)).toBeCloseTo(0.375);
    expect(buildingWeight(3000)).toBeCloseTo(0.25);
  });
});
