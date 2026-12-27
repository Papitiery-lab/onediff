import type { Db } from "@/core/db";
import { fakeVerify, hashPassword, verifyPassword } from "./password";
import { hashToken, normalizeEmail } from "./store";
import { randomBytes } from "node:crypto";
import { usernameProblem } from "./username";

export class UsernameTaken extends Error {
  constructor() {
    super("pseudo already used");
  }
}

/** Counts an event under `key`; true while fewer than `max` happened in the last `minutes`. */
export async function allow(db: Db, key: string, max: number, minutes: number): Promise<boolean> {
  const [row] = await db.query<{ n: string }>(
    `SELECT count(*) AS n FROM rate_events WHERE key = $1 AND at > now() - make_interval(mins => $2)`,
    [key, minutes],
  );
  return Number(row?.n ?? 0) < max;
}

export async function record(db: Db, key: string): Promise<void> {
  await db.query(`INSERT INTO rate_events (key) VALUES ($1)`, [key]);
  // Housekeeping: nothing older than a day is ever read.
  if (Math.random() < 0.02) await db.query(`DELETE FROM rate_events WHERE at < now() - interval '1 day'`);
}

export async function clear(db: Db, key: string): Promise<void> {
  await db.query(`DELETE FROM rate_events WHERE key = $1`, [key]);
}

export async function usernameAvailable(db: Db, username: string, exceptUser: string | null = null): Promise<boolean> {
  const rows = await db.query(`SELECT 1 FROM users WHERE lower(username) = lower($1) AND ($2::uuid IS NULL OR id <> $2::uuid)`, [username, exceptUser]);
  return rows.length === 0;
}

/** Sets or changes the pseudo (also the displayed name). Throws UsernameTaken when someone has it. */
export async function setUsername(db: Db, userId: string, username: string): Promise<void> {
  const u = username.trim();
  if (usernameProblem(u)) throw new Error("invalid pseudo");
  try {
    await db.query(`UPDATE users SET username = $2, name = $2 WHERE id = $1`, [userId, u]);
  } catch (e) {
    if (/users_username_lower|unique/i.test(String((e as Error).message))) throw new UsernameTaken();
    throw e;
  }
}

/** Ends the account's sessions, except the one whose token hash is `keep` (a new password signs the others out). */
export async function endSessions(db: Db, userId: string, keep: string | null = null): Promise<void> {
  await db.query(`DELETE FROM sessions WHERE user_id = $1 AND ($2::text IS NULL OR token_hash <> $2)`, [userId, keep]);
}

export async function hasPassword(db: Db, userId: string): Promise<boolean> {
  return (await db.query(`SELECT 1 FROM passwords WHERE user_id = $1`, [userId])).length > 0;
}

export async function setPassword(db: Db, userId: string, password: string): Promise<void> {
  const hash = await hashPassword(password);
  await db.query(
    `INSERT INTO passwords (user_id, hash) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET hash = EXCLUDED.hash, updated_at = now()`,
    [userId, hash],
  );
}

/** Finds the account behind an e-mail identity or a pseudo (identifier typed on the sign-in form). */
export async function findUserByLogin(db: Db, login: string): Promise<string | null> {
  const id = login.trim();
  const email = normalizeEmail(id);
  const rows = email
    ? await db.query<{ user_id: string }>(`SELECT user_id FROM identities WHERE provider = 'email' AND subject = $1`, [email])
    : await db.query<{ user_id: string }>(`SELECT id AS user_id FROM users WHERE lower(username) = lower($1)`, [id]);
  return rows[0]?.user_id ?? null;
}

/** Checks login + password; returns the user id or null (same cost whether or not the account exists). */
export async function checkPassword(db: Db, login: string, password: string): Promise<string | null> {
  const userId = await findUserByLogin(db, login);
  if (!userId) return fakeVerify(password);
  const [row] = await db.query<{ hash: string }>(`SELECT hash FROM passwords WHERE user_id = $1`, [userId]);
  if (!row) return fakeVerify(password);
  return (await verifyPassword(password, row.hash)) ? userId : null;
}

export type TokenKind = "login" | "signup" | "reset";

const EMAIL_TOKEN_MINUTES = 15;
const newToken = () => randomBytes(32).toString("base64url");

/** A sign-up confirmation: the pseudo and the password hash wait here until the address is proven. */
export async function createSignupToken(db: Db, email: string, username: string, password: string): Promise<string> {
  const token = newToken();
  await db.query(
    `INSERT INTO email_tokens (token_hash, email, expires_at, kind, username, pwd_hash)
     VALUES ($1, $2, now() + make_interval(mins => $3), 'signup', $4, $5)`,
    [hashToken(token), email, EMAIL_TOKEN_MINUTES, username, await hashPassword(password)],
  );
  return token;
}

export async function createResetToken(db: Db, email: string): Promise<string> {
  const token = newToken();
  await db.query(`INSERT INTO email_tokens (token_hash, email, expires_at, kind) VALUES ($1, $2, now() + make_interval(mins => $3), 'reset')`, [
    hashToken(token),
    email,
    EMAIL_TOKEN_MINUTES,
  ]);
  return token;
}

/** True when the token exists, is unused and not expired (does not use it: the reset page only shows its form). */
export async function resetTokenValid(db: Db, token: string): Promise<boolean> {
  const rows = await db.query(
    `SELECT 1 FROM email_tokens WHERE token_hash = $1 AND kind = 'reset' AND used_at IS NULL AND expires_at > now()`,
    [hashToken(token)],
  );
  return rows.length > 0;
}

/** Uses a reset token and returns the account whose e-mail it proves (null if no account has this e-mail). */
export async function consumeResetToken(db: Db, token: string): Promise<string | null> {
  const [row] = await db.query<{ email: string }>(
    `UPDATE email_tokens SET used_at = now() WHERE token_hash = $1 AND kind = 'reset' AND used_at IS NULL AND expires_at > now() RETURNING email`,
    [hashToken(token)],
  );
  if (!row) return null;
  return findUserByLogin(db, row.email);
}

/**
 * Uses a sign-up token and creates the account: user, e-mail identity (now proven), password, pseudo.
 * If the pseudo was taken in between, the account is still created without it.
 */
export async function consumeSignupToken(db: Db, token: string): Promise<{ userId: string; email: string; username: string | null } | "exists" | null> {
  const [row] = await db.query<{ email: string; username: string; pwd_hash: string }>(
    `UPDATE email_tokens SET used_at = now() WHERE token_hash = $1 AND kind = 'signup' AND used_at IS NULL AND expires_at > now()
     RETURNING email, username, pwd_hash`,
    [hashToken(token)],
  );
  if (!row) return null;
  const taken = await db.query(`SELECT 1 FROM identities WHERE provider = 'email' AND subject = $1`, [row.email]);
  if (taken.length) return "exists";
  const [u] = await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ($1) RETURNING id`, [row.email.split("@")[0].slice(0, 60)]);
  let username: string | null = null;
  try {
    await setUsername(db, u.id, row.username);
    username = row.username;
  } catch (e) {
    if (!(e instanceof UsernameTaken)) throw e;
  }
  await db.query(`INSERT INTO identities (provider, subject, user_id, label) VALUES ('email', $1, $2, $1)`, [row.email, u.id]);
  await db.query(`INSERT INTO passwords (user_id, hash) VALUES ($1, $2)`, [u.id, row.pwd_hash]);
  return { userId: u.id, email: row.email, username };
}
