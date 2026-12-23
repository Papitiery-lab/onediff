import { describe, expect, it } from "vitest";
import { teamStacks } from "./player-stats";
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
});
