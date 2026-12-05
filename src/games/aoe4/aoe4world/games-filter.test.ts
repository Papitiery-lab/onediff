import { describe, expect, it } from "vitest";
import { gamesLeaderboard } from "./labels";

// aoe4world's /players/{id}/games ignores a leaderboard it doesn't know and returns every game.
// The profile's modes use "rm_1v1_elo"… keys, which that endpoint only knows as "rm_1v1"….
describe("gamesLeaderboard", () => {
  it("drops the _elo suffix of ranked team-size modes", () => {
    expect(gamesLeaderboard("rm_1v1_elo")).toBe("rm_1v1");
    expect(gamesLeaderboard("rm_2v2_elo")).toBe("rm_2v2");
    expect(gamesLeaderboard("rm_4v4_elo")).toBe("rm_4v4");
  });
  it("keeps keys the games endpoint already knows", () => {
    for (const k of ["rm_solo", "rm_team", "rm_1v1", "qm_1v1", "qm_4v4"]) expect(gamesLeaderboard(k)).toBe(k);
  });
  it("passes undefined through", () => {
    expect(gamesLeaderboard(undefined)).toBeUndefined();
  });
});
