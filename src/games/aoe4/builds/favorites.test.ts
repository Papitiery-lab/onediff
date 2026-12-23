import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { addFavorite, buildIdFrom, buildIdsIn, isFavorite, MAX_FAVORITES, myFavorites, removeFavorite } from "./favorites";

let db: Db;
let me: string;
let other: string;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
  await migrate(db);
  const user = async (name: string) => (await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ($1) RETURNING id`, [name]))[0].id;
  me = await user("me");
  other = await user("other");
});

describe("favourite builds", () => {
  it("reads a build id from an id or a link", () => {
    expect(buildIdFrom("3j9fiuhUJIXVPvYmjHnP")).toBe("3j9fiuhUJIXVPvYmjHnP");
    expect(buildIdFrom("https://aoe4guides.com/builds/3j9fiuhUJIXVPvYmjHnP?x=1")).toBe("3j9fiuhUJIXVPvYmjHnP");
    expect(buildIdFrom("https://onediff.app/en/aoe4/builds/u-abcdefghjk")).toBe("u-abcdefghjk");
    expect(buildIdFrom("https://evil.example/builds/3j9fiuhUJIXVPvYmjHnP")).toBeNull();
    expect(buildIdFrom("hello world")).toBeNull();
    expect(buildIdsIn("https://aoe4guides.com/builds/AAAAAAAAAA\nAAAAAAAAAA, https://aoe4guides.com/builds/BBBBBBBBBB nope")).toEqual(["AAAAAAAAAA", "BBBBBBBBBB"]);
  });

  it("keeps a player's favourites, per civilization, and only theirs", async () => {
    expect(await addFavorite(db, me, { id: "AAAAAAAAAA", civ: "ENG", title: "Longbows" })).toBe(true);
    expect(await addFavorite(db, me, { id: "AAAAAAAAAA", civ: "ENG", title: "Longbows" })).toBe(true);
    await addFavorite(db, me, { id: "u-abcdefghjk", civ: "FRE", title: "Knights" });
    await addFavorite(db, other, { id: "CCCCCCCCCC", civ: "ENG", title: "Other" });
    expect(await addFavorite(db, me, { id: "bad id", civ: "ENG", title: "x" })).toBe(false);
    expect((await myFavorites(db, me)).map((f) => f.id).sort()).toEqual(["AAAAAAAAAA", "u-abcdefghjk"]);
    expect(await myFavorites(db, me, "ENG")).toEqual([{ id: "AAAAAAAAAA", civ: "ENG", title: "Longbows" }]);
    expect(await isFavorite(db, me, "CCCCCCCCCC")).toBe(false);
    await removeFavorite(db, me, "AAAAAAAAAA");
    expect(await isFavorite(db, me, "AAAAAAAAAA")).toBe(false);
    expect(await isFavorite(db, other, "CCCCCCCCCC")).toBe(true);
  });

  it("stops at the limit", async () => {
    for (let i = 0; i < MAX_FAVORITES; i++) await addFavorite(db, me, { id: `ID${String(i).padStart(8, "0")}`, civ: "ENG", title: "b" });
    expect(await addFavorite(db, me, { id: "ZZZZZZZZZZ", civ: "ENG", title: "b" })).toBe(false);
  });
});
