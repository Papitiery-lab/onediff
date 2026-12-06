import { describe, expect, it } from "vitest";
import type { Game, LastGame, LastGamePlayer, Player } from "@/games/aoe4/aoe4world/types";
import { formOf, livePlayer, meHref, pickGame, splitTeams, statusOf, teamPlanHref } from "./live";

const player = (id: number, civ = "english", extra: Partial<LastGamePlayer> = {}): LastGamePlayer => ({
  profile_id: id,
  name: `P${id}`,
  civilization: civ,
  ...extra,
});

const game = (id: number, start: string, extra: Partial<LastGame> = {}): LastGame => ({
  game_id: id,
  started_at: start,
  map: "Dry Arabia",
  kind: "rm_2v2",
  leaderboard: "rm_team",
  ongoing: false,
  just_finished: false,
  teams: [[player(1), player(2)], [player(3), player(4)]],
  ...extra,
});

describe("pickGame", () => {
  it("prefers a game in progress over a more recent finished one", () => {
    const live = game(10, "2026-12-05T08:00:00Z", { ongoing: true });
    const later = game(11, "2026-12-05T09:00:00Z");
    expect(pickGame([later, live])?.game_id).toBe(10);
  });
  it("else takes the most recent game", () => {
    expect(pickGame([game(1, "2026-12-01T00:00:00Z"), null, game(2, "2026-12-02T00:00:00Z")])?.game_id).toBe(2);
  });
  it("never shows custom games", () => {
    expect(pickGame([game(1, "2026-12-01T00:00:00Z", { kind: "custom", ongoing: true })])).toBeNull();
    expect(statusOf(null)).toBe("none");
  });
});

describe("meHref", () => {
  it("opens the live game while an account plays, else the profile", () => {
    expect(meHref([null, game(1, "2026-12-01T00:00:00Z", { ongoing: true })])).toBe("/aoe4/partie-en-cours");
    expect(meHref([game(1, "2026-12-01T00:00:00Z", { ongoing: false })])).toBe("/aoe4/progression");
    expect(meHref([])).toBe("/aoe4/progression");
    // A custom game stays private, as on the live page.
    expect(meHref([game(1, "2026-12-01T00:00:00Z", { kind: "custom", ongoing: true })])).toBe("/aoe4/progression");
  });
});

describe("splitTeams", () => {
  it("finds the viewer's team whatever its position", () => {
    const s = splitTeams(game(1, "2026-12-01T00:00:00Z"), [99, 4]);
    expect(s.viewer).toBe(4);
    expect(s.mine.map((p) => p.profile_id)).toEqual([3, 4]);
    expect(s.others[0].map((p) => p.profile_id)).toEqual([1, 2]);
  });
});

describe("livePlayer", () => {
  it("reads the ladder from the game and civilizations from the profile", () => {
    const p = player(3, "mongols", {
      modes: { rm_team: { rating: 1210, rank_level: "diamond_1", win_rate: 54.6, games_count: 40, wins_count: 22, losses_count: 18, streak: 3 } },
    });
    const profile = {
      modes: {
        rm_team: {
          games_count: 40,
          wins_count: 22,
          losses_count: 18,
          civilizations: [
            { civilization: "rus", win_rate: 40, pick_rate: 20, games_count: 8 },
            { civilization: "mongols", win_rate: 61.2, pick_rate: 70, games_count: 28 },
          ],
        },
      },
    } as unknown as Player;
    const v = livePlayer(p, "rm_team", profile, null);
    expect(v.rating).toBe(1210);
    expect(v.winRate).toBe(55);
    expect(v.civGames).toBe(28);
    expect(v.civWinRate).toBe(61);
    expect(v.topCivs.map((c) => c.civilization)).toEqual(["mongols", "rus"]);
  });
  it("says a civilization is new for the player when the profile never saw it", () => {
    const v = livePlayer(player(3, "french"), "rm_team", { modes: { rm_team: { games_count: 1, wins_count: 1, losses_count: 0, civilizations: [] } } } as unknown as Player);
    expect(v.civGames).toBe(0);
    expect(livePlayer(player(3), "rm_team").civGames).toBeNull();
  });
});

describe("formOf", () => {
  it("lists wins and losses, most recent first", () => {
    const g = (result: "win" | "loss" | null) =>
      ({ teams: [[{ player: { profile_id: 3, result } }], [{ player: { profile_id: 5, result: null } }]] }) as unknown as Game;
    expect(formOf(3, [g("win"), g(null), g("loss")])).toEqual([true, false]);
  });
});

describe("teamPlanHref", () => {
  const p = (civilization: string) => ({ civilization }) as never;
  const game = (kind: string) => ({ kind }) as never;
  it("fills the team tool with both teams", () => {
    expect(teamPlanHref({ game: game("qm_2v2"), allies: [p("french"), p("rus")], opponents: [[p("mongols"), p("english")]] })).toBe(
      "/aoe4/outils/compositions?mode=rm_2v2&n1=french&n2=rus&e1=mongols&e2=english",
    );
  });
  it("passes the map along", () => {
    expect(teamPlanHref({ game: { kind: "rm_1v1", map: "Dry Arabia" } as never, allies: [p("french")], opponents: [[p("mongols")]] })).toBe(
      "/aoe4/outils/compositions?mode=rm_1v1&n1=french&e1=mongols&carte=Dry+Arabia",
    );
  });
  it("works in 1v1 and skips incomplete teams", () => {
    expect(teamPlanHref({ game: game("rm_1v1"), allies: [p("french")], opponents: [[p("mongols")]] })).toBe("/aoe4/outils/compositions?mode=rm_1v1&n1=french&e1=mongols");
    expect(teamPlanHref({ game: game("rm_3v3"), allies: [p("french")], opponents: [[p("mongols")]] })).toBeNull();
  });
});
