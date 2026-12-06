import { describe, expect, it } from "vitest";
import summary from "./__fixtures__/game-263845103-summary.json";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import type { TopGame } from "@/games/aoe4/tools/top-games";
import { biggestGap, compareToPro, pickProGame } from "./pro-reference";

const game = summary as unknown as GameSummary;

const g = (id: number, a: [number, string, "win" | "loss", number], b: [number, string, "win" | "loss", number], duration = 1200): TopGame =>
  ({
    game_id: id,
    duration,
    teams: [a, b].map(([profile_id, civilization, result, rating]) => [{ player: { profile_id, name: `p${profile_id}`, civilization, result, rating } }]),
  }) as unknown as TopGame;

describe("pickProGame", () => {
  const top = new Set([1, 2]);
  it("prefers the same matchup, then a win, then the rating", () => {
    const games = [
      g(10, [1, "jin_dynasty", "win", 2200], [9, "english", "loss", 2000]),
      g(11, [2, "jin_dynasty", "loss", 2100], [8, "scots", "win", 2100]),
      g(12, [2, "jin_dynasty", "win", 2050], [7, "scots", "loss", 2000]),
    ];
    expect(pickProGame(games, top, "jin_dynasty", ["scots"])).toMatchObject({ gameId: 12, sameMatchup: true });
    expect(pickProGame(games, top, "jin_dynasty", ["french"])).toMatchObject({ gameId: 10, sameMatchup: false });
  });
  it("skips short games, other civs and non-top players", () => {
    const games = [g(13, [1, "jin_dynasty", "win", 2200], [9, "english", "loss", 2000], 200), g(14, [9, "jin_dynasty", "win", 2000], [1, "french", "loss", 2000])];
    expect(pickProGame(games, top, "jin_dynasty", [])).toBeNull();
  });
});

describe("compareToPro", () => {
  it("sets two players on the same marks and names the largest gap", () => {
    const papi = game.players.find((p) => p.name === "Papitiery")!;
    const xuspet = game.players.find((p) => p.name.startsWith("xuspet"))!;
    const marks = compareToPro(papi, xuspet, game.duration, game.duration);
    expect(marks.map((m) => m.key)).toContain("feudal");
    const feudal = marks.find((m) => m.key === "feudal")!;
    expect(feudal.mine).toBe(273);
    expect(feudal.pro).toBe(288);
    const gap = biggestGap(marks);
    if (gap) expect(gap.mine).not.toBeNull();
  });
  it("finds nothing to work on when the viewer is ahead everywhere", () => {
    expect(biggestGap([{ key: "feudal", mine: 250, pro: 300, as: "time", higherIsBetter: false }])).toBeNull();
    expect(biggestGap([{ key: "villagers8", mine: 20, pro: 28, as: "int", higherIsBetter: true }])?.key).toBe("villagers8");
  });
});
