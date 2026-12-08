import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { clientIp, throttled } from "./rate-limit";

let db: Db;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
});

describe("throttled", () => {
  it("lets max calls through, then refuses, per key", async () => {
    for (let i = 0; i < 3; i++) expect(await throttled(db, "a", 3, 1)).toBe(false);
    expect(await throttled(db, "a", 3, 1)).toBe(true);
    expect(await throttled(db, "b", 3, 1)).toBe(false);
  });
  it("never blocks without a database or when it fails", async () => {
    expect(await throttled(null, "a", 1, 1)).toBe(false);
    const broken: Db = { query: async () => { throw new Error("down"); } };
    expect(await throttled(broken, "a", 1, 1)).toBe(false);
  });
  it("reads the first forwarded address", () => {
    expect(clientIp(new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } }))).toBe("1.2.3.4");
  });
});
