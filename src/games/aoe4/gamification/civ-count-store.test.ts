import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { COUNT_MAX_AGE_MS, countIsStale, saveCivCount, storedCivCount } from "./civ-count-store";

describe("stored civ counts", () => {
  it("keeps the newest count of a player", async () => {
    const pg = new PGlite();
    const db: Db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
    await migrate(db);
    await migrate(db);
    expect(await storedCivCount(db, 1)).toBeNull();
    await saveCivCount(db, 1, { asOf: "2026-12-20T10:00:00.000Z", counts: [["french", 153], ["jin_dynasty", 63]] });
    expect(await storedCivCount(db, 1)).toEqual({ asOf: "2026-12-20T10:00:00.000Z", counts: [["french", 153], ["jin_dynasty", 63]] });
    // A count taken earlier (a slow request finishing late) does not replace it; a later one does.
    await saveCivCount(db, 1, { asOf: "2026-12-19T10:00:00.000Z", counts: [["french", 150]] });
    expect((await storedCivCount(db, 1))?.counts[0]).toEqual(["french", 153]);
    await saveCivCount(db, 1, { asOf: "2026-12-23T10:00:00.000Z", counts: [["french", 155]] });
    expect(await storedCivCount(db, 1)).toEqual({ asOf: "2026-12-23T10:00:00.000Z", counts: [["french", 155]] });
    expect(await storedCivCount(db, 2)).toBeNull();
  });
});

describe("countIsStale", () => {
  const asOf = "2026-12-20T10:00:00.000Z";
  const now = Date.parse("2026-12-23T10:00:00.000Z");
  const after = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(asOf) + (i + 1) * 3_600_000).toISOString());

  it("is fresh while the latest games reach back to the count", () => {
    expect(countIsStale(asOf, [...after(10), "2026-12-19T10:00:00.000Z"], 50, now)).toBe(false);
    expect(countIsStale(asOf, after(10), 50, now)).toBe(false);
    expect(countIsStale(asOf, [], 50, now)).toBe(false);
  });

  it("is stale when a full list of games all started after it, or when it is too old", () => {
    expect(countIsStale(asOf, after(50), 50, now)).toBe(true);
    expect(countIsStale(asOf, [], 50, Date.parse(asOf) + COUNT_MAX_AGE_MS + 1)).toBe(true);
  });
});
