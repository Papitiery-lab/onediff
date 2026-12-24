import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { parseSlots } from "@/games/aoe4/coach/coach";
import { addGoal, addPlanCivs, getGoalPicks, GOALS_MAX, PLAN_TARGET, listGoals, removeGoal, saveGoalPicks, setSlot } from "./personal-goals";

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
    expect(await addGoal(db, user, { civ: "jeanne_darc", target: 50, since: "2026-12-13T23:00:00.000Z", mode: "team" })).toBe(true);
    const [goal] = await listGoals(db, user);
    expect(goal).toMatchObject({ civ: "jeanne_darc", target: 50, since: "2026-12-13T23:00:00.000Z", mode: "team" });
    for (let i = 1; i < GOALS_MAX; i++) await addGoal(db, user, { civ: "jin_dynasty", target: 10, since: goal.since, mode: "all" });
    expect(await addGoal(db, user, { civ: "mongols", target: 10, since: goal.since, mode: "solo" })).toBe(false);
    await removeGoal(db, user, goal.id);
    expect((await listGoals(db, user)).map((g) => g.civ)).not.toContain("jeanne_darc");
  });

  it("keeps the weekly picks, and clears them to go back to automatic goals", async () => {
    expect(parseSlots(["civ", "v15", "v15", "bank"])).toEqual(["auto", "v15", "auto"]);
    expect(await getGoalPicks(db, user)).toEqual(["auto", "auto", "auto"]);
    await saveGoalPicks(db, user, ["pressure", "none", "auto"]);
    expect(await getGoalPicks(db, user)).toEqual(["pressure", "none", "auto"]);
    // Picking the same goal on another card moves it there.
    expect(setSlot(await getGoalPicks(db, user), 2, "pressure")).toEqual(["auto", "none", "pressure"]);
    expect(setSlot(["v15", "auto", "auto"], 5, "bank")).toEqual(["v15", "auto", "auto"]);
    await saveGoalPicks(db, user, ["auto", "auto", "auto"]);
    expect((await db.query(`SELECT 1 FROM user_goal_picks WHERE user_id = $1`, [user])).length).toBe(0);
  });

  it("sends a quiz result to the plan: two civilizations to work on, one backup, none twice", async () => {
    expect(await addPlanCivs(db, user, ["jin_dynasty", "ottomans", "french", "mongols"], "2026-12-24T00:00:00.000Z")).toBe(3);
    expect((await listGoals(db, user)).map((g) => [g.civ, g.role, g.target])).toEqual([["jin_dynasty", "work", PLAN_TARGET], ["ottomans", "work", PLAN_TARGET], ["french", "backup", PLAN_TARGET]]);
    expect(await addPlanCivs(db, user, ["jin_dynasty", "ottomans", "french"], "2026-12-24T00:00:00.000Z")).toBe(0);
  });
});
