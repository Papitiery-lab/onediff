import { describe, expect, it } from "vitest";
import type { Game } from "./types";
import { pointsFromGames } from "./rating-history";

const p = (profile_id: number, rating: number | null, mmr: number | null, result: "win" | "loss" = "win") => ({
  player: { profile_id, name: String(profile_id), result, civilization: "french", rating, mmr, rating_diff: rating ? 12 : null },
});
const game = (id: number, at: string, teams: ReturnType<typeof p>[][]): Game =>
  ({ game_id: id, started_at: at, duration: 900, map: "Dry Arabia", kind: "rm_2v2", leaderboard: "rm_team", patch: 1, teams }) as Game;

describe("pointsFromGames", () => {
  const games = [
    game(2, "2026-12-02T20:00:00Z", [[p(1, null, 1144), p(5, null, 1264)], [p(7, null, 1303, "loss"), p(8, null, 1198, "loss")]]),
    game(1, "2026-12-01T20:00:00Z", [[p(9, 1200, 1200, "loss")], [p(1, 1150, 1150)]]),
  ];
  const points = pointsFromGames(games, 1);

  it("sorts oldest first and uses the MMR when the game has no rating", () => {
    expect(points.map((x) => x.rating)).toEqual([1150, 1144]);
  });

  it("averages the opposing team only", () => {
    expect(points[1].opponents).toBe(Math.round((1303 + 1198) / 2));
    expect(points[0].opponents).toBe(1200);
  });

  it("skips games without the account", () => {
    expect(pointsFromGames(games, 42)).toEqual([]);
  });
});
