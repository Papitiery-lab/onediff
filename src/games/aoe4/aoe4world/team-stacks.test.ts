import { describe, expect, it } from "vitest";
import { teamStacks, topAndBottom } from "./player-stats";
import type { AccountGame } from "./accounts";

const p = (id: number, civ: string, result: "win" | "loss") => ({ player: { profile_id: id, name: `P${id}`, civilization: civ, result } });
const g = (n: number, mates: number[], result: "win" | "loss", map = "Dry Arabia") => {
  const me = p(1, "jin_dynasty", result).player;
  return { account: 1, me, game: { game_id: n, map, teams: [[p(1, "jin_dynasty", result), ...mates.map((m) => p(m, m === 2 ? "scottish" : "chinese", result))], [p(9, "french", result === "win" ? "loss" : "win")]] } } as unknown as AccountGame;
};

describe("team stacks", () => {
  it("groups the games played with the same usual teammates", () => {
    const games = [g(1, [2, 3], "win"), g(2, [2, 3], "win"), g(3, [2, 3], "loss", "Altai"), g(4, [2], "win"), g(5, [2], "loss"), g(6, [2], "win")];
    const [trio, duo] = teamStacks(games, [1]);
    expect(trio.mates.map((m) => m.profileId)).toEqual([2, 3]);
    expect(trio).toMatchObject({ games: 3, wins: 2, winRate: 67 });
    expect(trio.comps[0]).toEqual({ key: "jin_dynasty+scottish+chinese", games: 3, wins: 2, winRate: 67 });
    expect(trio.maps).toEqual([{ key: "Dry Arabia", games: 2, wins: 2, winRate: 100 }]);
    expect(duo).toMatchObject({ games: 3, wins: 2 });
  });

  it("lists the most played maps first, not a perfect record over two games", () => {
    const games = [
      ...[1, 2, 3, 4, 5, 6].map((n) => g(n, [2], n <= 3 ? "win" : "loss", "Lipany")),
      g(7, [2], "win", "The Pit"),
      g(8, [2], "win", "The Pit"),
      g(9, [2], "win", "Altai"),
    ];
    const [duo] = teamStacks(games, [1]);
    expect(duo.maps).toEqual([
      { key: "Lipany", games: 6, wins: 3, winRate: 50 },
      { key: "The Pit", games: 2, wins: 2, winRate: 100 },
    ]);
  });
});

describe("top and bottom by win rate", () => {
  const line = (key: string, games: number, winRate: number) => ({ key, games, winRate });
  it("keeps lines played enough, best first then the worst of the rest, none in both", () => {
    const lines = [line("a", 199, 52), line("b", 5, 100), line("c", 36, 33), line("d", 64, 66), line("e", 20, 40), line("f", 10, 60)];
    const { best, worst } = topAndBottom(lines, 10, 2);
    expect(best.map((l) => l.key)).toEqual(["d", "f"]);
    expect(worst.map((l) => l.key)).toEqual(["c", "e"]);
    expect(topAndBottom(lines, 10, 5)).toMatchObject({ best: { length: 5 }, worst: [] });
  });
});
