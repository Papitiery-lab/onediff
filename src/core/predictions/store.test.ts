import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { signInWith } from "@/core/account/store";
import { claimBadgeCoins, claimWeekly, leaderboard, pendingTournaments, picksIn, placePrediction, settleTournament, standingOf, wallet } from "./store";
import { badgeGrants, outcome, payouts, predictionBadge, votingState, weekKey } from "./scoring";

let db: Db;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
});
const user = (n: string) => signInWith(db, { provider: "discord", subject: n, label: n, name: n }, null);
const vote = (userId: string, matchKey: string, pick: 1 | 2, stake = 0) =>
  placePrediction(db, { userId, game: "aoe4", tournament: "T/1", matchKey, pick, sides: ["Hera", "Viper"], startsAt: "2020-01-01T10:00:00.000Z", stake });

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

describe("1Coins", () => {
  it("shares the pool between winners, and refunds when nobody is right", () => {
    const p = payouts([
      { id: "a", stake: 100, status: "won" },
      { id: "b", stake: 300, status: "won" },
      { id: "c", stake: 400, status: "lost" },
      { id: "d", stake: 50, status: "void" },
    ]);
    expect([p.get("a"), p.get("b"), p.get("c"), p.get("d")]).toEqual([200, 600, 0, 50]);
    const none = payouts([{ id: "a", stake: 100, status: "lost" }]);
    expect(none.get("a")).toBe(100);
  });

  it("starts at 1000, refuses a stake above the wallet, and pays out at settlement", async () => {
    const [a, b] = [await user("a"), await user("b")];
    expect((await wallet(db, a)).available).toBe(1000);
    expect(await vote(a, "m1", 1, 1500)).toBe("insufficient");
    expect(await vote(a, "m1", 1, 600)).toBe("ok");
    expect((await wallet(db, a)).available).toBe(400);
    // Changing the stake of the same bet counts what it already holds.
    expect(await vote(a, "m1", 1, 900)).toBe("ok");
    await vote(b, "m1", 2, 300);
    await settleTournament(db, "aoe4", "T/1", [{ key: "m1", winner: 1, sides: ["Hera", "Viper"] }]);
    expect((await wallet(db, a)).balance).toBe(1300);
    expect((await wallet(db, b)).balance).toBe(700);
    expect((await leaderboard(db, null, 10, "coins")).map((s) => [s.name, s.coins])).toEqual([["a", 1300], ["b", 700]]);
  });

  it("never leaves a player under 100 coins", async () => {
    const a = await user("a");
    await vote(a, "m1", 1, 1000);
    await vote(await user("b"), "m1", 2, 10);
    await settleTournament(db, "aoe4", "T/1", [{ key: "m1", winner: 2, sides: ["Hera", "Viper"] }]);
    expect((await wallet(db, a)).balance).toBe(100);
  });
});

describe("badge coins are priced from today's rates", () => {
  it("reprices grants paid at old rates", async () => {
    const a = await user("a");
    await db.query(`INSERT INTO coin_grants (user_id, kind, ref, amount) VALUES ($1, 'badge', 'aoe4:mastery:jin:bronze', 20), ($1, 'badge', 'aoe4:mastery:jin:silver', 40)`, [a]);
    const w = await wallet(db, a);
    expect([w.grants, w.balance]).toEqual([15, 1015]);
  });
});

describe("scoring", () => {
  it("voids a vote when the draw changed", () => {
    expect(outcome(1, "Hera", 1, ["Hera", "Viper"])).toEqual({ status: "won", points: 10 });
    expect(outcome(1, "Hera", 2, ["Hera", "Viper"])).toEqual({ status: "lost", points: 0 });
    expect(outcome(1, "Hera", 1, ["TheViper", "Viper"]).status).toBe("void");
    expect(outcome(2, "Jiglypuf62 + Mokomi", 2, ["A + B", "jiglypuf62 + mokomi"])).toEqual({ status: "won", points: 10 });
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

describe("other 1Coins sources", () => {
  it("pays the weekly bonus once per week, and badge tiers once each", async () => {
    const a = await user("a");
    const day = new Date("2026-12-07T10:00:00Z");
    expect(await claimWeekly(db, a, day)).toBe(200);
    expect(await claimWeekly(db, a, new Date("2026-12-12T10:00:00Z"))).toBeNull();
    expect(await claimWeekly(db, a, new Date("2026-12-14T10:00:00Z"))).toBe(200);
    expect((await wallet(db, a)).balance).toBe(1400);
    await db.query(`INSERT INTO user_badges (user_id, game, badge, step) VALUES ($1, 'aoe4', 'mastery:jin', 'silver-1'), ($1, 'aoe4', 'style:cav', 'on')`, [a]);
    expect(await claimBadgeCoins(db, a)).toBe(15);
    expect(await claimBadgeCoins(db, a)).toBe(0);
    expect((await wallet(db, a)).balance).toBe(1415);
  });
  it("numbers weeks from Monday", () => {
    expect(weekKey(new Date("2026-12-07T00:00:00Z"))).toBe(weekKey(new Date("2026-12-13T23:00:00Z")));
    expect(weekKey(new Date("2026-12-13T23:00:00Z"))).not.toBe(weekKey(new Date("2026-12-14T00:00:00Z")));
  });
  it("pays each Conqueror level beyond the first", () => {
    expect(badgeGrants("aoe4", "m", "conqueror-3").reduce((n, g) => n + g.amount, 0)).toBe(5 + 10 + 20 + 35 + 60 + 100 + 50);
    expect(badgeGrants("aoe4", "m", "on")).toEqual([]);
  });
});
