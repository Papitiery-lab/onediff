import { describe, expect, it } from "vitest";
import { readHabits } from "@/core/gamification/habits";
import { badgeGrants } from "@/core/predictions/scoring";
import { stepRank } from "@/core/gamification/leagues";
import type { RankEntry } from "@/games/lol/riot/client";
import { LOL_HABITS, lolHabitGame, type LolHabitGame } from "./habits";
import { lolLeagueStep, lolLeagueSteps } from "./leagues";

const entry = (queueType: string, tier: string, rank: string): RankEntry => ({ queueType, tier, rank, leaguePoints: 0, wins: 0, losses: 0 });

describe("lol leagues", () => {
  it("climbs one step at a time from Iron to Challenger", () => {
    const path = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND"].flatMap((t) => ["IV", "III", "II", "I"].map((d) => lolLeagueStep(t, d)!));
    path.push(...["MASTER", "GRANDMASTER", "CHALLENGER"].map((t) => lolLeagueStep(t, "I")!));
    expect(path.every(Boolean)).toBe(true);
    for (let i = 1; i < path.length; i++) expect(stepRank(path[i])).toBeGreaterThan(stepRank(path[i - 1]));
  });
  it("pays Gold → Platinum", () => {
    const gold = badgeGrants("lol", "league:solo", lolLeagueStep("GOLD", "I")!).reduce((n, g) => n + g.amount, 0);
    const plat = badgeGrants("lol", "league:solo", lolLeagueStep("PLATINUM", "IV")!).reduce((n, g) => n + g.amount, 0);
    expect(plat).toBeGreaterThan(gold);
  });
  it("keeps the best of each ladder", () => {
    const s = lolLeagueSteps([entry("RANKED_SOLO_5x5", "GOLD", "II"), entry("RANKED_FLEX_SR", "SILVER", "I"), entry("RANKED_TFT", "DIAMOND", "I")]);
    expect(Object.fromEntries(s)).toEqual({ "league:solo": "gold-3", "league:flex": "silver-4" });
    expect(lolLeagueStep("WOOD", "I")).toBeNull();
  });
});

describe("lol habits", () => {
  const g = (deaths: number, kda: number): LolHabitGame => ({ at: "2026-12-01T00:00:00Z", deaths, kda, participation: 60, visionPerMin: 1 });
  it("reads tiers and which way it goes", () => {
    const games = [...Array(10)].map(() => g(4, 4)).concat([...Array(10)].map(() => g(7, 2)));
    const r = Object.fromEntries(readHabits(LOL_HABITS, games).map((x) => [x.key, x]));
    expect(r.deaths.tier).toBe("diamond");
    expect(r.deaths.improving).toBe(true);
    expect(r.kda.tier).toBe("platinum");
    expect(r.vision.tier).toBe("gold");
  });
  it("skips remakes", () => {
    expect(lolHabitGame({ remake: true, minutes: 3 } as never)).toBeNull();
  });
});
