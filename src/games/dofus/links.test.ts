import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { isLinkCode, readShared } from "./link-code";
import { linkData, linkFor } from "./links";
import { decodeBuild, encodeBuild, newBuild } from "./model";

let db: Db;
let me: string;
let other: string;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
  const rows = await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ('a'), ('b') RETURNING id`);
  [me, other] = rows.map((r) => r.id);
});
const long = (name: string) => encodeBuild({ ...newBuild("x"), name, cls: "iop" });

describe("short links", () => {
  it("opens the same build", async () => {
    const code = (await linkFor(db, me, long("Élan d'été")))!;
    expect(isLinkCode(code)).toBe(true);
    expect(decodeBuild((await linkData(db, code))!, "x")).toMatchObject({ name: "Élan d'été", cls: "iop" });
  });
  it("keeps one link for the same build of a player, another for a changed build or another player", async () => {
    const code = await linkFor(db, me, long("A"));
    expect(await linkFor(db, me, long("A"))).toBe(code);
    expect(await linkFor(db, me, long("B"))).not.toBe(code);
    expect(await linkFor(db, other, long("A"))).not.toBe(code);
  });
  it("draws another code when the first is taken", async () => {
    const codes = ["aaaaaaaa", "aaaaaaaa", "bbbbbbbb"];
    const make = () => codes.shift()!;
    expect(await linkFor(db, me, long("A"), make)).toBe("aaaaaaaa");
    expect(await linkFor(db, me, long("B"), make)).toBe("bbbbbbbb");
    expect(decodeBuild((await linkData(db, "aaaaaaaa"))!, "x")?.name).toBe("A");
  });
  it("refuses what is not a build, and knows nothing of an unknown code", async () => {
    for (const x of ["", "hello", 12, null, "a".repeat(9000)]) expect(await linkFor(db, me, x)).toBeNull();
    expect(await linkData(db, "zzzzzzzz")).toBeNull();
    expect(await linkData(db, "' OR 1=1")).toBeNull();
  });
  it("goes with the account", async () => {
    const code = (await linkFor(db, me, long("A")))!;
    await db.query(`DELETE FROM users WHERE id = $1`, [me]);
    expect(await linkData(db, code)).toBeNull();
  });
});

describe("a pasted link", () => {
  it("is short, long, or the bare text", () => {
    expect(readShared(" https://onediff.app/d/abCD2345 ")).toEqual({ code: "abCD2345" });
    expect(readShared("https://onediff.app/en/d/abCD2345?x=1")).toEqual({ code: "abCD2345" });
    expect(readShared("abCD2345")).toEqual({ code: "abCD2345" });
    expect(readShared(`https://onediff.app/dofus/la-forge?partage=${long("A")}`)).toEqual({ data: long("A") });
    expect(readShared(long("A"))).toEqual({ data: long("A") });
  });
});
