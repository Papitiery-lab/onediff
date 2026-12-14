import { describe, expect, it } from "vitest";
import type { SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { computeFacts } from "./aoe4";
import { isMilitary } from "./army";
import { isVillagerKey } from "./unit-kinds";

const unit = (icon: string, finished: number[], destroyed: number[] = []) => ({ type: "Unit", icon, finished, constructed: [], destroyed });
const player = (items: ReturnType<typeof unit>[]) => ({ civilization: "order_of_the_dragon", buildOrder: items, actions: {}, _stats: {}, scores: {}, resources: { timestamps: [], food: [], wood: [], gold: [], stone: [] } }) as unknown as SummaryPlayer;

describe("villager keys (Order of the Dragon gilded villagers, 08/12 audit)", () => {
  it("knows the three villagers and nothing else", () => {
    expect(["villager", "mounted_villager", "gilded_villager"].every(isVillagerKey)).toBe(true);
    expect(isVillagerKey("gilded_man_at_arms")).toBe(false);
  });

  it("never counts a gilded villager as army", () => {
    expect(isMilitary("gilded_villager")).toBe(false);
    expect(isMilitary("gilded_knight")).toBe(true);
  });

  it("counts gilded villagers as villagers in the game facts", () => {
    const f = computeFacts(player([unit("icons/races/hre_historic/units/gilded_villager", [30, 70, 110, 150])]));
    expect(f.villagersBuilt).toBe(4);
    expect(f.longestVillagerGap).toEqual({ from: 30, to: 70 });
  });
});

import { countsAsVillagerLoss } from "./unit-kinds";
import { scoreboard } from "./scoreboard";
import longGame from "./__fixtures__/game-263552145-summary.json";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";

describe("villagers lost", () => {
  it("leaves out the deaths after 30:00 (deleted on purpose for army room)", () => {
    expect(countsAsVillagerLoss(1800)).toBe(true);
    expect(countsAsVillagerLoss(1801)).toBe(false);
    expect(countsAsVillagerLoss(0)).toBe(false);
    // Stone Cold loses 1 villager at 23:00, then deletes 44 after 30:00 (30 of them at 42:13-42:16).
    const row = scoreboard(longGame as unknown as GameSummary).find((r) => r.name === "Stone Cold Steve Autism");
    expect(row?.villagersLost).toBe(1);
  });
});
