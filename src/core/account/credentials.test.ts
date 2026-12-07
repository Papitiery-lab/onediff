import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import {
  allow,
  checkPassword,
  consumeResetToken,
  consumeSignupToken,
  createResetToken,
  createSignupToken,
  endSessions,
  findUserByLogin,
  hasPassword,
  record,
  resetTokenValid,
  setPassword,
  setUsername,
  UsernameTaken,
  usernameAvailable,
} from "./credentials";
import { hashPassword, passwordProblem, verifyPassword } from "./password";
import { consumeEmailToken, createEmailToken, createSession, signInWith, userForSession } from "./store";
import { usernameProblem } from "./username";

let db: Db;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
});

const signup = async (email = "a@b.fr", pseudo = "Papi_42", pw = "un-bon-mot-de-passe") =>
  consumeSignupToken(db, await createSignupToken(db, email, pseudo, pw));

describe("password hashing", () => {
  it("verifies the right password only, with a salted scrypt hash", async () => {
    const h = await hashPassword("correct horse battery");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(h).not.toContain("correct");
    expect(await verifyPassword("correct horse battery", h)).toBe(true);
    expect(await verifyPassword("correct horse batterz", h)).toBe(false);
    expect(await hashPassword("correct horse battery")).not.toBe(h);
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });

  it("rejects short, long and guessable passwords", () => {
    expect(passwordProblem("court")).toBe("short");
    expect(passwordProblem("x".repeat(129))).toBe("long");
    expect(passwordProblem("aaaaaaaaaaaa")).toBe("weak");
    expect(passwordProblem("motdepasse123")).toBe("weak");
    expect(passwordProblem("papitiery-2024!", ["Papitiery"])).toBe("weak");
    expect(passwordProblem("un-bon-mot-de-passe")).toBeNull();
  });
});

describe("pseudo rules", () => {
  it("accepts 3-20 chars of letters, digits, _ . - and refuses the rest", () => {
    expect(usernameProblem("Papi_42")).toBeNull();
    expect(usernameProblem("ab")).toBe("invalid");
    expect(usernameProblem("a".repeat(21))).toBe("invalid");
    expect(usernameProblem("pa pi")).toBe("invalid");
    expect(usernameProblem("pa<script>")).toBe("invalid");
    expect(usernameProblem("pa__pi")).toBe("invalid");
    expect(usernameProblem("Admin")).toBe("reserved");
  });
});

describe("sign-up with e-mail, pseudo and password", () => {
  it("creates nothing until the e-mail link is used, then signs in with e-mail or pseudo", async () => {
    const token = await createSignupToken(db, "a@b.fr", "Papi_42", "un-bon-mot-de-passe");
    expect(await findUserByLogin(db, "a@b.fr")).toBeNull();
    const made = await consumeSignupToken(db, token);
    expect(made).toMatchObject({ email: "a@b.fr", username: "Papi_42" });
    expect(await consumeSignupToken(db, token)).toBeNull(); // single use
    const id = (made as { userId: string }).userId;
    expect(await checkPassword(db, "a@b.fr", "un-bon-mot-de-passe")).toBe(id);
    expect(await checkPassword(db, "A@B.fr", "un-bon-mot-de-passe")).toBe(id);
    expect(await checkPassword(db, "papi_42", "un-bon-mot-de-passe")).toBe(id);
    expect(await checkPassword(db, "papi_42", "mauvais-mot-de-passe")).toBeNull();
    expect(await checkPassword(db, "inconnu", "un-bon-mot-de-passe")).toBeNull();
  });

  it("never stores the password in clear", async () => {
    await signup();
    const rows = await db.query<{ pwd_hash: string }>(`SELECT pwd_hash FROM email_tokens`);
    const hashes = await db.query<{ hash: string }>(`SELECT hash FROM passwords`);
    expect(JSON.stringify([rows, hashes])).not.toContain("un-bon-mot-de-passe");
  });

  it("a sign-up token cannot be used as a sign-in link, nor the reverse", async () => {
    const t = await createSignupToken(db, "a@b.fr", "Papi_42", "un-bon-mot-de-passe");
    expect(await consumeEmailToken(db, t)).toBeNull();
    const l = await createEmailToken(db, "a@b.fr", null);
    expect(await consumeSignupToken(db, l)).toBeNull();
    expect(await consumeResetToken(db, l)).toBeNull();
  });

  it("refuses an e-mail that already has an account", async () => {
    await signup();
    expect(await signup("a@b.fr", "Autre_1")).toBe("exists");
  });

  it("keeps the account but drops the pseudo when someone took it meanwhile", async () => {
    const t1 = await createSignupToken(db, "a@b.fr", "Papi_42", "un-bon-mot-de-passe");
    const t2 = await createSignupToken(db, "c@d.fr", "papi_42", "un-bon-mot-de-passe");
    await consumeSignupToken(db, t1);
    expect(await consumeSignupToken(db, t2)).toMatchObject({ email: "c@d.fr", username: null });
  });
});

describe("pseudo", () => {
  it("is unique whatever the case, and can be changed", async () => {
    const a = (await signup()) as { userId: string };
    const b = await signInWith(db, { provider: "discord", subject: "1", label: "d", name: "d" }, null);
    expect(await usernameAvailable(db, "PAPI_42")).toBe(false);
    expect(await usernameAvailable(db, "PAPI_42", a.userId)).toBe(true);
    await expect(setUsername(db, b, "papi_42")).rejects.toBeInstanceOf(UsernameTaken);
    await setUsername(db, b, "Nouveau-1");
    await setUsername(db, a.userId, "Renomme.2");
    expect(await usernameAvailable(db, "Papi_42")).toBe(true);
    const token = await createSession(db, b);
    expect(await userForSession(db, token)).toMatchObject({ name: "Nouveau-1", username: "Nouveau-1" });
  });

  it("is refused when it breaks the rules", async () => {
    const b = await signInWith(db, { provider: "discord", subject: "1", label: "d", name: "d" }, null);
    await expect(setUsername(db, b, "a b")).rejects.toThrow();
  });
});

describe("password reset", () => {
  it("lets the owner of the address choose a new password once, and ends the other sessions", async () => {
    const a = (await signup()) as { userId: string };
    const s1 = await createSession(db, a.userId);
    const token = await createResetToken(db, "a@b.fr");
    expect(await resetTokenValid(db, token)).toBe(true);
    expect(await consumeResetToken(db, token)).toBe(a.userId);
    expect(await resetTokenValid(db, token)).toBe(false);
    expect(await consumeResetToken(db, token)).toBeNull();
    await setPassword(db, a.userId, "nouveau-mot-de-passe");
    await endSessions(db, a.userId);
    expect(await userForSession(db, s1)).toBeNull();
    expect(await checkPassword(db, "a@b.fr", "un-bon-mot-de-passe")).toBeNull();
    expect(await checkPassword(db, "a@b.fr", "nouveau-mot-de-passe")).toBe(a.userId);
  });

  it("gives nothing for an address without account", async () => {
    expect(await consumeResetToken(db, await createResetToken(db, "nobody@x.fr"))).toBeNull();
  });

  it("an account without password (Steam + e-mail link) can add one", async () => {
    const u = await signInWith(db, { provider: "email", subject: "z@z.fr", label: "z@z.fr", name: "z" }, null);
    expect(await hasPassword(db, u)).toBe(false);
    expect(await checkPassword(db, "z@z.fr", "whatever-whatever")).toBeNull();
    await setPassword(db, u, "whatever-whatever");
    expect(await checkPassword(db, "z@z.fr", "whatever-whatever")).toBe(u);
  });
});

describe("rate limiting", () => {
  it("allows a few tries per key in the window, then blocks", async () => {
    for (let i = 0; i < 5; i++) {
      expect(await allow(db, "k", 5, 15)).toBe(true);
      await record(db, "k");
    }
    expect(await allow(db, "k", 5, 15)).toBe(false);
    expect(await allow(db, "other", 5, 15)).toBe(true);
  });
});
