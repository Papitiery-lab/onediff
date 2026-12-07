import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { signInWith } from "@/core/account/store";
import { leaderboard, pendingTournaments, picksIn, placePrediction, settleTournament, standingOf } from "./store";
import { outcome, predictionBadge, votingState } from "./scoring";

let db: Db;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
});
const user = (n: string) => signInWith(db, { provider: "discord", subject: n, label: n, name: n }, null);
const vote = (userId: string, matchKey: string, pick: 1 | 2) =>
  placePrediction(db, { userId, game: "aoe4", tournament: "T/1", matchKey, pick, sides: ["Hera", "Viper"], startsAt: "2020-01-01T10:00:00.000Z" });

describe("predictions", () => {
  it("keeps one vote per match, changeable while pending", async () => {
    const a = await user("a");
    await vote(a, "m1", 1);
    await vote(a, "m1", 2);
    const p = (await picksIn(db, a, "aoe4", "T/1")).get("m1")!;
    expect([p.pick, p.pickName]).toEqual([2, "Viper"]);
  });

  it("settles from the results: 10 points per right vote, ranking and rank", async () => {
    const [a, b] = [await user("a"), await user("b")];
    await vote(a, "m1", 1);
    await vote(a, "m2", 1);
    await vote(b, "m1", 2);
    expect(await pendingTournaments(db, "aoe4")).toEqual(["T/1"]);
    const n = await settleTournament(db, "aoe4", "T/1", [
      { key: "m1", winner: 1, sides: ["Hera", "Viper"] },
      { key: "m2", winner: 2, sides: ["Hera", "Viper"] },
      { key: "m3", winner: 0, sides: ["Hera", "Viper"] },
    ]);
    expect(n).toBe(3);
    const board = await leaderboard(db, null);
    expect(board.map((s) => [s.name, s.points, s.won, s.lost])).toEqual([["a", 10, 1, 1], ["b", 0, 0, 1]]);
    expect((await standingOf(db, b, "aoe4"))!.rank).toBe(2);
    expect(await pendingTournaments(db, "aoe4")).toEqual([]);
    // A settled vote can no longer be changed.
    await vote(a, "m1", 2);
    expect((await picksIn(db, a, "aoe4", "T/1")).get("m1")!.status).toBe("won");
  });
});

describe("scoring", () => {
  it("voids a vote when the draw changed", () => {
    expect(outcome(1, "Hera", 1, ["Hera", "Viper"])).toEqual({ status: "won", points: 10 });
    expect(outcome(1, "Hera", 2, ["Hera", "Viper"])).toEqual({ status: "lost", points: 0 });
    expect(outcome(1, "Hera", 1, ["TheViper", "Viper"]).status).toBe("void");
  });
  it("opens voting only before the start of a known match", () => {
    const m = { date: "2026-12-10T10:00:00.000Z", opponents: ["A", "B"] as [string, string], winner: 0 as const, games: [] };
    expect(votingState(m, Date.parse("2026-12-10T09:59:00Z"))).toBe("open");
    expect(votingState(m, Date.parse("2026-12-10T10:00:00Z"))).toBe("closed");
    expect(votingState({ ...m, date: null }, 0)).toBe("unknown");
    expect(votingState({ ...m, opponents: ["A", null] }, 0)).toBe("unknown");
  });
  it("gives a badge from the total", () => {
    expect(predictionBadge(0).name).toBeNull();
    expect(predictionBadge(10).name).toBe("Bronze");
    expect(predictionBadge(300, "en").name).toBe("Gold");
  });
});
