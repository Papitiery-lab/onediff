import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { backOff, takeSlot } from "./gate";

async function freshDb(): Promise<Db> {
  const pg = new PGlite();
  const db: Db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
  return db;
}

describe("takeSlot", () => {
  it("lets one call through per interval, for every instance sharing the database", async () => {
    const db = await freshDb();
    expect(await takeSlot(db, "liquipedia:parse", 30)).toBe(true);
    expect(await takeSlot(db, "liquipedia:parse", 30)).toBe(false);
    // Another gate keeps its own pace.
    expect(await takeSlot(db, "liquipedia:query", 2)).toBe(true);
    // Once the interval is over, the next call goes.
    await db.query("UPDATE api_gate SET next_at = now() - interval '1 second' WHERE name = 'liquipedia:parse'");
    expect(await takeSlot(db, "liquipedia:parse", 30)).toBe(true);
  });

  it("holds every call during a back-off", async () => {
    const db = await freshDb();
    await backOff(db, "liquipedia:query", 600);
    expect(await takeSlot(db, "liquipedia:query", 2)).toBe(false);
  });
});
