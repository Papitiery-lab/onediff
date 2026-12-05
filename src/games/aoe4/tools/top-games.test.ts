import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { bestGames, topMeta, type TopGame } from "./top-games";

const game = (id: number, rating: number, a: [number, string, "win" | "loss"], b: [number, string, "win" | "loss"], extra: Partial<TopGame> = {}): TopGame => ({
  game_id: id, started_at: "2026-12-04T20:00:00Z", duration: 1500, map: "Dry Arabia", kind: "rm_1v1", leaderboard: "rm_solo", patch: 1,
  average_rating: rating,
  teams: [[{ player: { profile_id: a[0], name: `p${a[0]}`, civilization: a[1], result: a[2] } }], [{ player: { profile_id: b[0], name: `p${b[0]}`, civilization: b[1], result: b[2] } }]],
  ...extra,
});

const games = [
  game(1, 2000, [1, "french", "win"], [2, "english", "loss"]),
  game(2, 2200, [1, "french", "loss"], [3, "mongols", "win"]),
  game(2, 2200, [1, "french", "loss"], [3, "mongols", "win"]),
  game(3, 2300, [4, "rus", "win"], [5, "rus", "loss"], { ongoing: true, duration: 0 }),
  game(4, 2400, [1, "rus", "win"], [5, "rus", "loss"], { duration: 59 }),
];

describe("top games", () => {
  it("keeps finished games once, best rating first", () => {
    expect(bestGames(games).map((g) => g.game_id)).toEqual([2, 1]);
  });
  it("counts only the top players' civilizations", () => {
    const m = topMeta(games, new Set([1, 3]));
    expect(m.games).toBe(2);
    expect(m.picks).toBe(3);
    expect(m.civs[0]).toMatchObject({ civilization: "french", picks: 2, wins: 1, winRate: 50 });
    expect(m.civs.find((c) => c.civilization === "english")).toBeUndefined();
  });
});
