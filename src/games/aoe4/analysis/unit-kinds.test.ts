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

import { villagerDeletions, countedVillagerDeaths } from "./villager-losses";
import { scoreboard } from "./scoreboard";
import longGame from "./__fixtures__/game-263552145-summary.json";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";

describe("villagers lost", () => {
  const game = longGame as unknown as GameSummary;
  const player = (name: string) => game.players.find((p) => p.name === name)!;
  it("leaves out the villagers deleted on purpose (10+ within 3 s with 90+ alive)", () => {
    // Stone Cold deletes 32 villagers between 42:11 and 42:16.
    expect(villagerDeletions(player("Stone Cold Steve Autism"))).toEqual([
      { from: 2531, to: 2533 },
      { from: 2536, to: 2536 },
    ]);
    expect(scoreboard(game).find((r) => r.name === "Stone Cold Steve Autism")?.villagersLost).toBe(12);
  });
  it("keeps raids and villagers lost in fights, even late", () => {
    expect(villagerDeletions(player("Papitiery"))).toEqual([]);
    expect(countedVillagerDeaths(player("Papitiery")).length).toBe(66);
  });
});

import { isCavalryKey } from "./unit-kinds";
import { label } from "@/games/aoe4/data/names";

describe("cavalry of the newer civilizations", () => {
  it("reads the Sengoku yari, Jin iron pagodas and Macedonian riddari as cavalry", () => {
    for (const k of ["yari", "yari_age2", "yari_age4", "iron_pagoda", "kipchak_age3", "riddari_age3", "palatine_cataphracts_bulk_train", "mounted_samurai", "torguud"]) {
      expect(isCavalryKey(k), k).toBe(true);
    }
    for (const k of ["spearman", "kanabo_age2", "atgeir_age2", "zhanma_swordsman", "scout", "mounted_villager"]) expect(isCavalryKey(k), k).toBe(false);
  });
  it("names them", () => {
    expect(label("riddari_age3", "en")).toBe("Riddari");
    expect(label("palatine_cataphracts_bulk_train", "en")).toBe("Cataphract");
    expect(label("yari", "en")).toBe("Yari Cavalry");
  });
});
