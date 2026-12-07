import { describe, expect, it, vi } from "vitest";

vi.mock("@/games/aoe4/aoe4world/client", () => ({
  getPlayer: vi.fn(async (id: number) => {
    if (id === 2) throw new Error("down");
    return { name: "A", profile_id: id, modes: { rm_solo: { rating: 1500, rank_level: "gold_2" }, rm_team: { rating: 1200, rank_level: "silver_1" } } };
  }),
}));
vi.mock("@/games/sc2/pulse/client", () => ({
  getPlayer: vi.fn(async () => ({ rating: 4200, leagueMax: "master", teams: [{ league: "diamond" }] })),
}));

import { accountLevels } from "./levels";

const game = (g: string, profileId: number, name: string) => ({ game: g, profileId, kind: "mine" as const, name, steamId: null, avatar: null, verified: true, platform: null });

describe("accountLevels", () => {
  it("gives one entry per account of every game and platform, with a level or a reason", async () => {
    const out = await accountLevels({
      mine: [game("aoe4", 1, "Papitiery"), game("aoe4", 2, "Autre"), game("sc2", 9, "Zerg")],
      platforms: [
        { platform: "riot", externalId: "a#euw", label: "A#EUW", verified: false },
        { platform: "riot", externalId: "b#euw", label: "B#EUW", verified: false },
        { platform: "battlenet", externalId: "1", label: "Papi#1234", verified: true },
      ],
    });
    expect(out.map((e) => [e.game, e.name, e.status])).toEqual([
      ["aoe4", "Papitiery", "ok"],
      ["aoe4", "Autre", "down"],
      ["sc2", "Zerg", "ok"],
      ["lol", "A#EUW", "soon"],
      ["lol", "B#EUW", "soon"],
      ["wow", "Papi#1234", "soon"],
    ]);
    expect(out[0].ladders).toEqual([
      { id: "rm_solo", rankLevel: "gold_2", rating: 1500 },
      { id: "rm_team", rankLevel: "silver_1", rating: 1200 },
    ]);
    expect(out[2].ladders[0]).toEqual({ id: "1v1", rankLevel: "diamond", rating: 4200 });
  });
});
