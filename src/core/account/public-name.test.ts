import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { createSession, signInWith, userForSession } from "./store";
import { createUser, neutralName, NEUTRALIZE_EMAIL_NAMES, publicNameSql } from "./public-name";

let db: Db;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
});

const shown = async (id: string) => (await db.query<{ n: string }>(`SELECT ${publicNameSql("u")} AS n FROM users u WHERE u.id = $1`, [id]))[0].n;

describe("public names", () => {
  it("never keeps the start of an e-mail address at sign-up", async () => {
    const id = await signInWith(db, { provider: "email", subject: "jane.doe@example.com", label: "jane.doe@example.com", name: "" }, null);
    const [row] = await db.query<{ name: string }>(`SELECT name FROM users WHERE id = $1`, [id]);
    expect(row.name).toBe(neutralName(id));
    expect(row.name).toMatch(/^Joueur-[0-9a-f]{4}$/);
    expect(row.name).not.toContain("jane");
    expect((await userForSession(db, await createSession(db, id)))?.name).toBe(neutralName(id));
  });

  it("shows a neutral name for older accounts named after their address, whatever the case", async () => {
    const id = await createUser(db, "Jane.Doe");
    await db.query(`INSERT INTO identities (provider, subject, user_id, label) VALUES ('email', 'jane.doe@example.com', $1, 'x')`, [id]);
    expect(await shown(id)).toBe(neutralName(id));
    expect((await userForSession(db, await createSession(db, id)))?.name).toBe(neutralName(id));
  });

  it("keeps real names and prefers the chosen pseudo", async () => {
    const steamId = await signInWith(db, { provider: "steam", subject: "1", label: "s", name: "Papitiery" }, null);
    expect(await shown(steamId)).toBe("Papitiery");
    const id = await createUser(db, null);
    await db.query(`UPDATE users SET username = 'Zed' WHERE id = $1`, [id]);
    expect(await shown(id)).toBe("Zed");
  });

  it("the one-off clean-up renames only the matching accounts and leaves sign-in untouched", async () => {
    const old = await createUser(db, "bob");
    await db.query(`INSERT INTO identities (provider, subject, user_id, label) VALUES ('email', 'BOB@example.com', $1, 'x')`, [old]);
    const other = await createUser(db, "Chosen name");
    await db.query(`INSERT INTO identities (provider, subject, user_id, label) VALUES ('email', 'bob2@example.com', $1, 'x')`, [other]);
    await db.query(NEUTRALIZE_EMAIL_NAMES);
    expect((await db.query<{ name: string }>(`SELECT name FROM users WHERE id = $1`, [old]))[0].name).toBe(neutralName(old));
    expect((await db.query<{ name: string }>(`SELECT name FROM users WHERE id = $1`, [other]))[0].name).toBe("Chosen name");
    expect(await db.query(`SELECT 1 FROM identities WHERE provider = 'email' AND subject = 'BOB@example.com' AND user_id = $1`, [old])).toHaveLength(1);
  });
});
