import { describe, expect, it } from "vitest";
import type { ModeStats } from "@/games/aoe4/aoe4world/types";
import { pillarBadge, progressBadge } from "./moment";

const mode = (current: [number, string, number], previous: [number, string, number][]): ModeStats => ({
  season: current[0],
  rank_level: current[1],
  games_count: current[2],
  wins_count: 0,
  losses_count: 0,
  previous_seasons: previous.map(([season, rank_level, games_count]) => ({ season, rank_level, games_count, wins_count: 0, losses_count: 0 })),
});

describe("Pilier", () => {
  it("counts seasons in a row in the same league, skipping short seasons", () => {
    const m = mode([15, "gold_2", 6], [[14, "platinum_1", 48], [13, "platinum_3", 136], [12, "platinum_2", 261], [11, "diamond_1", 50]]);
    const b = pillarBadge([m]);
    expect(b.earned).toBe(true);
    expect(b.name).toBe("Pilier du Platine");
    expect(b.detail).toBe("3 saisons de suite en Platine");
  });
  it("keeps the best ladder and stays positive when not earned", () => {
    const team = mode([15, "unranked", 0], [[14, "platinum_1", 48], [13, "diamond_1", 136], [12, "diamond_1", 261]]);
    const solo = mode([15, "silver_1", 20], [[14, "silver_3", 30]]);
    const b = pillarBadge([team, solo, undefined]);
    expect(b.earned).toBe(false);
    expect(b.name).toBe("Pilier de l'Argent");
    expect(b.detail).toBe("2 saisons de suite en Argent");
  });
});

describe("Progrès", () => {
  it("is earned by goals or by rank points", () => {
    expect(progressBadge({ games: 2, ratingGain: null, goalsDone: 2, goalsTotal: 3 }).earned).toBe(true);
    const up = progressBadge({ games: 4, ratingGain: 25, goalsDone: 0, goalsTotal: 3 });
    expect(up.earned).toBe(true);
    expect(up.detail).toBe("Cette semaine : 0 objectif tenu sur 3, +25 points de classement");
    const no = progressBadge({ games: 4, ratingGain: -10, goalsDone: 1, goalsTotal: 3 });
    expect(no.earned).toBe(false);
    expect(no.detail).toBe("Cette semaine : 1 objectif tenu sur 3");
  });
});
