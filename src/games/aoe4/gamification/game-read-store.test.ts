import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import type { GameRead } from "./game-read";
import { NO_READ, readKey, saveNoRead, saveRead, storedReads } from "./game-read-store";

const rating = (r: GameRead | typeof NO_READ | undefined) => (r && r !== NO_READ ? r.facts.extra?.rating : undefined);

const read = (rating: number): GameRead => ({ facts: { extra: { rating } } as GameRead["facts"], habit: null, opening: "fast_castle", setup: true });

describe("stored game reads", () => {
  it("keeps one read per player and game, asked for many games at once", async () => {
    const pg = new PGlite();
    const db: Db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
    await migrate(db);
    await migrate(db);
    await saveRead(db, 1, 100, 1, read(70));
    await saveRead(db, 1, 101, 1, read(55));
    await saveRead(db, 2, 100, 1, read(40));
    const got = await storedReads(db, [{ profileId: 1, gameId: 100 }, { profileId: 1, gameId: 101 }, { profileId: 1, gameId: 999 }], 1);
    expect([...got.keys()].sort()).toEqual([readKey(1, 100), readKey(1, 101)]);
    expect(got.get(readKey(1, 100))).toEqual(read(70));
    // The same game seen from the other player is its own row.
    expect(rating((await storedReads(db, [{ profileId: 2, gameId: 100 }], 1)).get(readKey(2, 100)))).toBe(40);
    expect((await storedReads(db, [], 1)).size).toBe(0);
  });

  it("ignores rows of another version of the calculations, and replaces them when read again", async () => {
    const pg = new PGlite();
    const db: Db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
    await migrate(db);
    await saveRead(db, 1, 100, 1, read(70));
    expect((await storedReads(db, [{ profileId: 1, gameId: 100 }], 2)).size).toBe(0);
    await saveRead(db, 1, 100, 2, read(72));
    expect(rating((await storedReads(db, [{ profileId: 1, gameId: 100 }], 2)).get(readKey(1, 100)))).toBe(72);
    expect((await storedReads(db, [{ profileId: 1, gameId: 100 }], 1)).size).toBe(0);
  });

  it("remembers a game that has no read, until the calculations change or a read comes", async () => {
    const pg = new PGlite();
    const db: Db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
    await migrate(db);
    await saveNoRead(db, 1, 100, 1);
    expect((await storedReads(db, [{ profileId: 1, gameId: 100 }], 1)).get(readKey(1, 100))).toBe(NO_READ);
    // Another version of the calculations asks again.
    expect((await storedReads(db, [{ profileId: 1, gameId: 100 }], 2)).size).toBe(0);
    await saveRead(db, 1, 100, 1, read(61));
    expect(rating((await storedReads(db, [{ profileId: 1, gameId: 100 }], 1)).get(readKey(1, 100)))).toBe(61);
  });
});
