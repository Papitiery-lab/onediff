import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { signInWith } from "@/core/account/store";
import { claimWeekly, leaderboard, placePrediction, settleTournament, wallet } from "./store";
import { closeSeason, endedSeasons, seasonReward, FIRST_SEASON, lastSeason, parisMonthStart, seasonAt } from "./season";

let db: Db;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
});

describe("season reset", () => {
  it("waits for the end date, archives the ranking, restarts points and coins, and runs only once", async () => {
    const a = await signInWith(db, { provider: "discord", subject: "a", label: "a", name: "a" }, null);
    await placePrediction(db, { userId: a, game: "aoe4", tournament: "T/1", matchKey: "m1", pick: 1, sides: ["Hera", "Viper"], startsAt: "2020-01-01T10:00:00.000Z", stake: 200 });
    await settleTournament(db, "aoe4", "T/1", [{ key: "m1", winner: 1, sides: ["Hera", "Viper"] }]);
    await claimWeekly(db, a);
    const before = await wallet(db, a);
    expect(before.balance).toBeGreaterThan(1000);

    expect(await closeSeason(db, "2026", 2000, 1000)).toBeNull();
    expect((await leaderboard(db, null))).toHaveLength(1);

    expect(await closeSeason(db, "2026", 2000, 3000)).toBe(1);
    expect(await leaderboard(db, null)).toHaveLength(0);
    // Coins restart from 1 000, plus the season reward of the winner (kept after the reset).
    expect((await wallet(db, a)).balance).toBe(1000 + seasonReward(1));
    const last = await lastSeason(db);
    expect(last?.season).toBe("2026");
    expect(last?.rows[0]).toMatchObject({ rank: 1, name: "a", points: 10, coins: before.balance });

    expect(await closeSeason(db, "2026", 2000, 4000)).toBeNull();
  });
});

describe("season calendar (Paris time)", () => {
  it("ends the first season on 1 January 2027 at midnight Paris, then every quarter", () => {
    expect(FIRST_SEASON.endsAt).toBe(Date.parse("2026-12-31T23:00:00Z"));
    expect(parisMonthStart(2027, 3)).toBe(Date.parse("2027-03-31T22:00:00Z")); // 1 April, summer time
    expect(parisMonthStart(2027, 6)).toBe(Date.parse("2027-06-30T22:00:00Z"));
    expect(parisMonthStart(2027, 9)).toBe(Date.parse("2027-09-30T22:00:00Z"));
    expect(parisMonthStart(2027, 12)).toBe(Date.parse("2027-12-31T23:00:00Z")); // 1 January 2028, winter time
  });
  it("finds the running season and the ones already over", () => {
    expect(seasonAt(Date.parse("2026-12-23T10:00:00Z")).id).toBe("2026");
    expect(seasonAt(Date.parse("2027-01-01T00:00:00Z")).id).toBe("2027-T1");
    expect(seasonAt(Date.parse("2027-05-10T10:00:00Z")).id).toBe("2027-T2");
    expect(seasonAt(Date.parse("2027-05-10T10:00:00Z")).endsAt).toBe(Date.parse("2027-06-30T22:00:00Z"));
    expect(endedSeasons(Date.parse("2026-12-23T10:00:00Z"))).toEqual([]);
    expect(endedSeasons(Date.parse("2027-07-02T10:00:00Z")).map((x) => x.id)).toEqual(["2026", "2027-T1", "2027-T2"]);
  });
});
