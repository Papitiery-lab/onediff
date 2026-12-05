import { createHash, randomBytes } from "node:crypto";
import type { Db } from "@/core/db";

export type Provider = "discord" | "steam" | "email";
export type Kind = "mine" | "favorite";
export type User = { id: string; name: string };
export type Identity = { provider: Provider; subject: string; label: string };
export type GameAccount = {
  game: string;
  profileId: number;
  kind: Kind;
  name: string;
  steamId: string | null;
  avatar: string | null;
  verified: boolean;
};

export const SESSION_DAYS = 90;
const EMAIL_TOKEN_MINUTES = 15;

export const hashToken = (token: string) => createHash("sha256").update(token).digest("base64url");
const newToken = () => randomBytes(32).toString("base64url");

export class IdentityTaken extends Error {
  constructor() {
    super("identity linked to another 1DIFF account");
  }
}

/**
 * Signs in with a provider. A known identity opens its account; a new one is linked
 * to `current` (adding a way to sign in) or creates a new account.
 */
export async function signInWith(db: Db, id: Identity & { name: string }, current: string | null): Promise<string> {
  const [found] = await db.query<{ user_id: string }>(
    `SELECT user_id FROM identities WHERE provider = $1 AND subject = $2`,
    [id.provider, id.subject],
  );
  if (found) {
    if (current && found.user_id !== current) throw new IdentityTaken();
    await db.query(`UPDATE identities SET label = $3 WHERE provider = $1 AND subject = $2`, [id.provider, id.subject, id.label]);
    return found.user_id;
  }
  let userId = current;
  if (!userId) {
    const [u] = await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ($1) RETURNING id`, [id.name.slice(0, 60)]);
    userId = u.id;
  }
  await db.query(`INSERT INTO identities (provider, subject, user_id, label) VALUES ($1, $2, $3, $4)`, [
    id.provider,
    id.subject,
    userId,
    id.label,
  ]);
  return userId;
}

export async function createSession(db: Db, userId: string): Promise<string> {
  const token = newToken();
  await db.query(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))`, [
    hashToken(token),
    userId,
    SESSION_DAYS,
  ]);
  return token;
}

export async function userForSession(db: Db, token: string | undefined): Promise<User | null> {
  if (!token) return null;
  const [u] = await db.query<User>(
    `SELECT u.id, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  return u ?? null;
}

export async function deleteSession(db: Db, token: string | undefined): Promise<void> {
  if (token) await db.query(`DELETE FROM sessions WHERE token_hash = $1`, [hashToken(token)]);
}

export async function identities(db: Db, userId: string): Promise<Identity[]> {
  return db.query<Identity>(`SELECT provider, subject, label FROM identities WHERE user_id = $1 ORDER BY created_at`, [userId]);
}

/** Removes a way to sign in, but never the last one (the account would be lost). */
export async function unlinkIdentity(db: Db, userId: string, provider: Provider, subject: string): Promise<boolean> {
  const rows = await db.query(
    `DELETE FROM identities WHERE user_id = $1 AND provider = $2 AND subject = $3
       AND (SELECT count(*) FROM identities WHERE user_id = $1) > 1 RETURNING subject`,
    [userId, provider, subject],
  );
  return rows.length > 0;
}

type Row = { game: string; profile_id: string | number; kind: Kind; name: string; steam_id: string | null; avatar: string | null; verified: boolean };
const toAccount = (r: Row): GameAccount => ({
  game: r.game,
  profileId: Number(r.profile_id),
  kind: r.kind,
  name: r.name,
  steamId: r.steam_id,
  avatar: r.avatar,
  verified: r.verified,
});

export async function gameAccounts(db: Db, userId: string): Promise<GameAccount[]> {
  const rows = await db.query<Row>(
    `SELECT game, profile_id, kind, name, steam_id, avatar, verified FROM game_accounts WHERE user_id = $1
     ORDER BY kind DESC, verified DESC, added_at`,
    [userId],
  );
  return rows.map(toAccount);
}

/** Adds or updates a game account. A verified "mine" is never downgraded by a later favorite. */
export async function saveGameAccount(db: Db, userId: string, a: Omit<GameAccount, "verified"> & { verified?: boolean }): Promise<void> {
  await db.query(
    `INSERT INTO game_accounts (user_id, game, profile_id, kind, name, steam_id, avatar, verified)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (user_id, game, profile_id) DO UPDATE SET
       kind = CASE WHEN game_accounts.kind = 'mine' AND game_accounts.verified THEN 'mine' ELSE EXCLUDED.kind END,
       name = EXCLUDED.name,
       steam_id = COALESCE(EXCLUDED.steam_id, game_accounts.steam_id),
       avatar = COALESCE(EXCLUDED.avatar, game_accounts.avatar),
       verified = game_accounts.verified OR EXCLUDED.verified`,
    [userId, a.game, a.profileId, a.kind, a.name.slice(0, 60), a.steamId, a.avatar, a.verified ?? false],
  );
}

export async function removeGameAccount(db: Db, userId: string, game: string, profileId: number): Promise<void> {
  await db.query(`DELETE FROM game_accounts WHERE user_id = $1 AND game = $2 AND profile_id = $3`, [userId, game, profileId]);
}

export async function setKind(db: Db, userId: string, game: string, profileId: number, kind: Kind): Promise<void> {
  await db.query(`UPDATE game_accounts SET kind = $4 WHERE user_id = $1 AND game = $2 AND profile_id = $3 AND NOT verified`, [
    userId,
    game,
    profileId,
    kind,
  ]);
}

/** A one-time sign-in link token, valid 15 minutes. `linkTo` adds the e-mail to an existing account. */
export async function createEmailToken(db: Db, email: string, linkTo: string | null): Promise<string> {
  const token = newToken();
  await db.query(
    `INSERT INTO email_tokens (token_hash, email, link_to, expires_at) VALUES ($1, $2, $3, now() + make_interval(mins => $4))`,
    [hashToken(token), email, linkTo, EMAIL_TOKEN_MINUTES],
  );
  return token;
}

export async function consumeEmailToken(db: Db, token: string): Promise<{ email: string; linkTo: string | null } | null> {
  const [row] = await db.query<{ email: string; link_to: string | null }>(
    `UPDATE email_tokens SET used_at = now() WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
     RETURNING email, link_to`,
    [hashToken(token)],
  );
  return row ? { email: row.email, linkTo: row.link_to } : null;
}

export const normalizeEmail = (raw: string): string | null => {
  const e = raw.trim().toLowerCase();
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(e) ? e : null;
};
