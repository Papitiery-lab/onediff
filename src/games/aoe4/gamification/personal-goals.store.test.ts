import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { addGoal, getGoalPicks, GOALS_MAX, listGoals, parsePicks, removeGoal, saveGoalPicks } from "./personal-goals";

let db: Db;
let user: string;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
  user = (await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ('Papitiery') RETURNING id`))[0].id;
});

describe("personal goals store", () => {
  it("adds, lists and removes a player's goals, up to the limit", async () => {
    expect(await addGoal(db, user, { civ: "jeanne_darc", target: 50, since: "2026-12-13T23:00:00.000Z" })).toBe(true);
    const [goal] = await listGoals(db, user);
    expect(goal).toMatchObject({ civ: "jeanne_darc", target: 50, since: "2026-12-13T23:00:00.000Z" });
    for (let i = 1; i < GOALS_MAX; i++) await addGoal(db, user, { civ: "jin_dynasty", target: 10, since: goal.since });
    expect(await addGoal(db, user, { civ: "mongols", target: 10, since: goal.since })).toBe(false);
    await removeGoal(db, user, goal.id);
    expect((await listGoals(db, user)).map((g) => g.civ)).not.toContain("jeanne_darc");
  });

  it("keeps the weekly picks, and clears them to go back to automatic goals", async () => {
    expect(parsePicks(["civ", "nope", "civ", "v15", "bank", "volume"])).toEqual(["civ", "v15", "bank"]);
    await saveGoalPicks(db, user, ["pressure", "civ"]);
    expect(await getGoalPicks(db, user)).toEqual(["pressure", "civ"]);
    await saveGoalPicks(db, user, ["volume"]);
    expect(await getGoalPicks(db, user)).toEqual(["volume"]);
    await saveGoalPicks(db, user, []);
    expect(await getGoalPicks(db, user)).toEqual([]);
  });
});
