import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { syncBadges } from "./store";

let db: Db;
let user: string;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
  user = (await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ('Papitiery') RETURNING id`))[0].id;
});

describe("syncBadges", () => {
  it("starts a collection, then reports new steps and lost badges once", async () => {
    const first = await syncBadges(db, user, "aoe4", new Map([["mastery:jin_dynasty", "bronze-1"], ["style:cav", "on"], ["style:cow", null]]));
    expect(first.first).toBe(true);
    expect(first.gained.map((g) => g.badge)).toEqual(["mastery:jin_dynasty", "style:cav"]);

    const second = await syncBadges(db, user, "aoe4", new Map([["mastery:jin_dynasty", "silver-1"], ["style:cav", null]]));
    expect(second.first).toBe(false);
    expect(second.gained).toEqual([{ badge: "mastery:jin_dynasty", step: "silver-1", previous: "bronze-1" }]);
    expect(second.lost).toEqual([{ badge: "style:cav", step: "on", previous: "on" }]);

    const third = await syncBadges(db, user, "aoe4", new Map([["mastery:jin_dynasty", "silver-1"], ["style:cav", "on"]]));
    expect(third.gained).toEqual([{ badge: "style:cav", step: "on", previous: null }]);
    expect(third.lost).toEqual([]);
  });

  it("keeps games apart", async () => {
    await syncBadges(db, user, "aoe4", new Map([["style:cav", "on"]]));
    expect((await syncBadges(db, user, "lol", new Map([["style:cav", "on"]]))).first).toBe(true);
  });

  it("keeps the best league: going back down loses nothing and pays nothing twice", async () => {
    await syncBadges(db, user, "aoe4", new Map([["league:rm_solo", "platinum-2"]]));
    const down = await syncBadges(db, user, "aoe4", new Map([["league:rm_solo", "gold-3"]]));
    expect(down.gained).toEqual([]);
    expect(down.lost).toEqual([]);
    const gone = await syncBadges(db, user, "aoe4", new Map([["league:rm_solo", null]]));
    expect(gone.lost).toEqual([]);
    const up = await syncBadges(db, user, "aoe4", new Map([["league:rm_solo", "platinum-3"]]));
    expect(up.gained).toEqual([{ badge: "league:rm_solo", step: "platinum-3", previous: "platinum-2" }]);
  });
});
