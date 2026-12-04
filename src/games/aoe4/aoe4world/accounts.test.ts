import { describe, expect, it } from "vitest";
import { civTotals, mergeGames, parseProfileIds, totalsByMode } from "./accounts";
import type { Game, Player } from "./types";

const player = (name: string, modes: Player["modes"]): Player => ({ name, profile_id: 1, site_url: "", modes });
const game = (id: number, at: string, pid: number, civ: string, result: "win" | "loss"): Game => ({
  game_id: id,
  started_at: at,
  duration: 600,
  map: "Dry Arabia",
  kind: "rm_2v2",
  leaderboard: "rm_team",
  patch: 1,
  teams: [[{ player: { profile_id: pid, name: "x", result, civilization: civ } }]],
});

describe("parseProfileIds", () => {
  it("accepts ids, links and separators, without duplicates", () => {
    expect(parseProfileIds("8916202, https://aoe4world.com/players/22906154-2-A-I-Easy 8916202")).toEqual([8916202, 22906154]);
    expect(parseProfileIds(["8916202", "22906154"])).toEqual([8916202, 22906154]);
    expect(parseProfileIds(undefined)).toEqual([]);
  });
});

describe("totalsByMode", () => {
  it("adds games and wins, keeps the best rating and who holds it", () => {
    const t = totalsByMode([
      player("A", { rm_2v2_elo: { games_count: 300, wins_count: 150, losses_count: 150, rating: 1131, max_rating: 1288 } }),
      player("B", { rm_2v2_elo: { games_count: 100, wins_count: 60, losses_count: 40, rating: 1323, max_rating: 1330 }, rm_team: { games_count: 0, wins_count: 0, losses_count: 0 } }),
    ]);
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ mode: "rm_2v2_elo", games: 400, wins: 210, bestRating: 1323, bestBy: "B", maxRating: 1330 });
    expect(t[0].winRate).toBeCloseTo(52.5);
  });
});

describe("mergeGames and civTotals", () => {
  it("sorts newest first, drops a game shared by two accounts and counts civs", () => {
    const merged = mergeGames([
      { account: 1, games: [game(10, "2026-12-01", 1, "french", "win"), game(30, "2026-12-03", 1, "french", "loss")] },
      { account: 2, games: [game(20, "2026-12-02", 2, "rus", "win"), game(30, "2026-12-03", 2, "rus", "loss")] },
    ]);
    expect(merged.map((g) => g.game.game_id)).toEqual([30, 20, 10]);
    expect(civTotals(merged)).toEqual([
      { civilization: "french", games: 2, wins: 1, winRate: 50 },
      { civilization: "rus", games: 1, wins: 1, winRate: 100 },
    ]);
  });
});
