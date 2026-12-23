import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { signInWith } from "@/core/account/store";
import { claimWeekly, leaderboard, placePrediction, settleTournament, wallet } from "./store";
import { closeSeason, lastSeason } from "./season";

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
    expect((await wallet(db, a)).balance).toBe(1000);
    const last = await lastSeason(db);
    expect(last?.season).toBe("2026");
    expect(last?.rows[0]).toMatchObject({ rank: 1, name: "a", points: 10, coins: before.balance });

    expect(await closeSeason(db, "2026", 2000, 4000)).toBeNull();
  });
});
