import { describe, expect, it } from "vitest";
import { mergeGames, type AccountGame } from "./accounts";
import type { Game } from "./types";
import { ageAdvice, ageTimes, bestAndWorst, durationTally, enemyOpeningTally, frequentRivals, frequentTeammates, headToHead, mapTally, matchupTally, median, recentForm, seasonsOf } from "./player-stats";
import { rankProgress } from "./stats";

const pl = (profile_id: number, result: "win" | "loss", rating_diff = 10) => ({
  player: { profile_id, name: `P${profile_id}`, result, civilization: "french", rating_diff },
});
const game = (id: number, map: string, duration: number, teams: ReturnType<typeof pl>[][], season = 15): Game =>
  ({ game_id: id, started_at: `2026-12-0${id}T20:00:00Z`, duration, map, kind: "rm_2v2", leaderboard: "rm_team", patch: 1, season, teams }) as Game;

// Account 1 and its second account 2, teammate 7 twice, teammate 8 once.
const games = mergeGames([
  {
    account: 1,
    games: [
      game(3, "The Pit", 1900, [[pl(1, "win", 15), pl(7, "win")], [pl(9, "loss"), pl(10, "loss")]]),
      game(2, "Dry Arabia", 700, [[pl(1, "loss", -12), pl(7, "loss")], [pl(9, "win"), pl(10, "win")]], 14),
    ],
  },
  { account: 2, games: [game(1, "The Pit", 400, [[pl(2, "loss", -8), pl(8, "loss")], [pl(9, "win"), pl(10, "win")]])] },
]);

describe("player stats", () => {
  it("counts maps with their win rate", () => {
    expect(mapTally(games)[0]).toEqual({ key: "The Pit", games: 2, wins: 1, winRate: 50 });
  });

  it("keeps every duration bucket, in order", () => {
    expect(durationTally(games).map((b) => b.games)).toEqual([1, 1, 0, 1]);
  });

  it("lists frequent teammates without the player's own accounts", () => {
    expect(frequentTeammates(games, [1, 2])).toEqual([{ profileId: 7, name: "P7", games: 2, wins: 1, winRate: 50 }]);
  });

  it("gives the recent form newest first, across accounts", () => {
    expect(recentForm(games).map((f) => [f.gameId, f.diff])).toEqual([
      [3, 15],
      [2, -12],
      [1, -8],
    ]);
  });

  it("lists seasons newest first", () => {
    expect(seasonsOf(games.map((g) => g.game))).toEqual([15, 14]);
  });
});

describe("age times", () => {
  const rows = ageTimes([
    { result: "win", feudalAt: 300, castleAt: 900, imperialAt: null },
    { result: "win", feudalAt: 320, castleAt: 1000, imperialAt: null },
    { result: "loss", feudalAt: 330, castleAt: 760, imperialAt: 1700 },
  ]);

  it("takes the median in wins and in losses", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(rows[0]).toMatchObject({ games: 3, win: 310, loss: 330 });
    expect(rows[2]).toMatchObject({ games: 1, win: null, loss: 1700 });
  });

  it("points out the biggest gap", () => {
    expect(ageAdvice(rows)).toMatch(/Château 3 minutes plus tôt quand tu perds/);
    expect(ageAdvice(ageTimes([{ result: "win", feudalAt: 300, castleAt: null, imperialAt: null }]))).toBeNull();
  });
});

describe("rankProgress", () => {
  it("counts the points to the next division", () => {
    expect(rankProgress(810)).toMatchObject({ level: "gold_2", next: { level: "gold_3", min: 900 }, missing: 90 });
    expect(rankProgress(399).next?.level).toBe("bronze_2");
    expect(rankProgress(1650)).toMatchObject({ level: "conqueror_3", next: null, missing: 0 });
  });
});

describe("headToHead", () => {
  const raw = games.map((g) => g.game);
  it("splits games played together and against", () => {
    const h = headToHead(raw, 1, 7);
    expect(h.together).toEqual({ games: 2, wins: 1, winRate: 50 });
    expect(h.against.games).toBe(0);
    const v = headToHead(raw, 1, 9);
    expect(v.against).toEqual({ games: 2, wins: 1, winRate: 50 });
    expect(v.latest[0].game.game_id).toBe(3);
  });
});

describe("matchups and strategies", () => {
  it("counts 1v1 matchups as my civ against theirs", () => {
    const g = mergeGames([{ account: 1, games: [game(4, "Arabia", 600, [[pl(1, "win")], [pl(9, "loss")]])] }]);
    expect(matchupTally(g, false)).toEqual([{ key: "french>french", games: 1, wins: 1, winRate: 100 }]);
  });

  it("counts each enemy civ once per team game", () => {
    const t = matchupTally(games, true);
    expect(t).toEqual([{ key: "french", games: 3, wins: 1, winRate: 33 }]);
  });

  it("splits favourable and unfavourable lines, with a minimum of games", () => {
    const r = bestAndWorst([
      { key: "a", games: 4, wins: 3, winRate: 75 },
      { key: "b", games: 3, wins: 0, winRate: 0 },
      { key: "c", games: 1, wins: 1, winRate: 100 },
      { key: "d", games: 2, wins: 1, winRate: 50 },
    ]);
    expect(r.good.map((x) => x.key)).toEqual(["a", "d"]);
    expect(r.bad.map((x) => x.key)).toEqual(["b"]);
  });

  it("tallies the openings of the other side", () => {
    expect(
      enemyOpeningTally([
        { result: "loss", enemyOpenings: [{ label: "Rush féodal" }] },
        { result: "win", enemyOpenings: [{ label: "Rush féodal" }, { label: "Boom" }] },
      ])[0],
    ).toEqual({ key: "Rush féodal", games: 2, wins: 1, winRate: 50 });
  });
});

describe("enemyCivTally", () => {
  it("counts my result against each enemy civ once per game", async () => {
    const { enemyCivTally, byWinRate } = await import("./player-stats");
    const pl = (id: number, civ: string) => ({ player: { profile_id: id, civilization: civ } });
    const game = (win: boolean, enemies: string[]) => ({
      account: 1,
      me: { profile_id: 1, civilization: "jin", result: win ? "win" : "loss" },
      game: { teams: [[pl(1, "jin")], enemies.map((c, i) => pl(10 + i, c))] },
    });
    const t = enemyCivTally([game(true, ["english", "english"]), game(false, ["english", "rus"])] as never);
    expect(t.find((x) => x.key === "english")).toMatchObject({ games: 2, wins: 1, winRate: 50 });
    expect(byWinRate(t).map((x) => x.key)).toEqual(["english", "rus"]);
  });
});

describe("frequentRivals", () => {
  const g = (id: number, me: "win" | "loss", foes: [number, string, string][], mates: number[] = []): AccountGame =>
    ({
      game: { teams: [[{ player: { profile_id: 1, name: "Me", civilization: "english" } }, ...mates.map((m) => ({ player: { profile_id: m, name: `M${m}`, civilization: "french" } }))], foes.map(([i, n, c]) => ({ player: { profile_id: i, name: n, civilization: c } }))] },
      account: 1,
      me: { profile_id: 1, result: me },
    }) as unknown as AccountGame;
  it("counts the opponents met several times, with the record and their civs", () => {
    const list = [g(1, "win", [[2, "Rex", "french"]]), g(2, "loss", [[2, "Rex", "french"]]), g(3, "win", [[2, "Rex", "mongols"], [3, "Zed", "rus"]]), g(4, "win", [[3, "Zed", "rus"]], [9])];
    const r = frequentRivals(list, [1]);
    expect(r.map((x) => x.name)).toEqual(["Rex", "Zed"]);
    expect(r[0]).toMatchObject({ games: 3, wins: 2, losses: 1, civs: ["french", "mongols"] });
    expect(r.some((x) => x.profileId === 9)).toBe(false);
  });
});
