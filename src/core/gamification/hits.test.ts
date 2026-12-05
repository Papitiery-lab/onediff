import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { countHits, recordHits } from "./hits";

let db: Db;
let user: string;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
  user = (await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ('Papitiery') RETURNING id`))[0].id;
});

describe("badge hits", () => {
  it("counts each game once and per account", async () => {
    const at = "2026-12-05T10:00:00Z";
    await recordHits(db, user, "aoe4", [
      { badge: "boomer", gameId: 1, profileId: 10, playedAt: at },
      { badge: "boomer", gameId: 2, profileId: 20, playedAt: at },
      { badge: "rusher", gameId: 3, profileId: 10, playedAt: at },
    ]);
    // A second visit reads the same games again, plus a new one.
    await recordHits(db, user, "aoe4", [
      { badge: "boomer", gameId: 1, profileId: 10, playedAt: at },
      { badge: "boomer", gameId: 4, profileId: 10, playedAt: at },
    ]);
    expect(await countHits(db, user, "aoe4", [10, 20])).toEqual(new Map([["boomer", 3], ["rusher", 1]]));
    expect((await countHits(db, user, "aoe4", [20])).get("boomer")).toBe(1);
  });
});
