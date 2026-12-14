import { describe, expect, it } from "vitest";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { habitSeries, readHabits } from "@/core/gamification/habits";
import { habitGame, HABITS, type HabitGame } from "./habits";

const empty = { timestamps: [], food: [], gold: [], stone: [], wood: [] };
const unit = (icon: string, finished: number[], destroyed: number[] = []) => ({ id: icon, icon, type: "Unit", finished, constructed: [], destroyed });
const player = (over: Partial<SummaryPlayer>): SummaryPlayer => ({
  profileId: 1, name: "x", civilization: "english", team: 0, apm: 0, result: "win", _stats: {}, actions: { feudalAge: [300] },
  scores: { total: 0, military: 0, economy: 0, technology: 0, society: 0 }, totalResourcesGathered: { total: 0 }, totalResourcesSpent: {},
  resources: empty, buildOrder: [], ...over,
});

// A villager every 20 s from 0:20 to 10:00 (one town center never stopping), 5 of them lost; the enemy loses 10 at 6:00.
const steady = Array.from({ length: 30 }, (_, i) => (i + 1) * 20);
const game = {
  gameId: 1, winReason: "", mapName: "", leaderboard: "rm_1v1", duration: 1500,
  players: [
    player({ profileId: 1, name: "me", buildOrder: [unit("icons/races/common/units/villager", steady, [400, 410, 420, 430, 440]), unit("icons/races/common/units/horseman_1", Array(10).fill(240))] }),
    player({ profileId: 2, name: "foe", team: 1, result: "loss", buildOrder: [unit("icons/races/common/units/villager", steady, Array(10).fill(360))] }),
  ],
} as unknown as GameSummary;

describe("habit measures", () => {
  it("reads a game", () => {
    const h = habitGame(game, 1, { gameId: 1, account: 1, at: "2026-12-01T10:00:00Z" })!;
    expect(h.won).toBe(true);
    expect(h.pace).toBeGreaterThanOrEqual(95);
    expect(h.idle).toBeLessThanOrEqual(5);
    expect(h.lost).toBe(5);
    expect(h.feudal).toBe(300);
    expect(habitGame(game, 99, { gameId: 1, account: 99, at: "" })).toBeNull();
  });
});

describe("habit tiers and curves", () => {
  const g = (idle: number, i: number): HabitGame => ({ gameId: i, account: 1, at: `2026-12-${String(i + 1).padStart(2, "0")}T10:00:00Z`, won: true, idle, pace: 90, lost: 6, pressure: 9, feudal: 280, rating: 60, impact: 100, impactShare: 0.4 });
  // Newest first: the last 10 games idle 8 %, the 10 before 20 %.
  const games = [...Array(10)].map((_, i) => g(8, 20 - i)).concat([...Array(10)].map((_, i) => g(20, 10 - i)));
  it("gives a tier, the next target and whether it improves", () => {
    const prod = readHabits(HABITS, games).find((x) => x.key === "production")!;
    expect(prod.average).toBe(8);
    expect(prod.tier).toBe("platinum");
    expect(prod.next).toEqual({ tier: "diamond", target: 7 });
    expect(prod.before).toBe(20);
    expect(prod.improving).toBe(true);
  });
  it("needs a few measured games", () => {
    expect(readHabits(HABITS, games.slice(0, 3)).every((x) => x.tier === null && x.average === null)).toBe(true);
  });
  it("draws the curve oldest first with a moving average", () => {
    const s = habitSeries(games, HABITS[0]);
    expect(s).toHaveLength(20);
    expect(s[0].value).toBe(20);
    expect(s[0].at < s[19].at).toBe(true);
    expect(s[19].average).toBe(8);
  });
});
