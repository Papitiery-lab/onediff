import { createHash, randomBytes } from "node:crypto";
import type { Db } from "@/core/db";
import type { PlatformId } from "./platforms";
import { createUser, publicNameSql } from "./public-name";

export type Provider = "discord" | "steam" | "email";
export type Kind = "mine" | "favorite";
export type User = { id: string; name: string; username: string | null };
export type Identity = { provider: Provider; subject: string; label: string };
export type GameAccount = {
  game: string;
  profileId: number;
  kind: Kind;
  name: string;
  steamId: string | null;
  avatar: string | null;
  verified: boolean;
  /** Where the account lives (steam, xbox…), null when unknown (favorites). */
  platform: PlatformId | null;
  /** The player let search engines index this profile (Martin, 15/12); only a verified own account can. */
  publicProfile?: boolean;
};
/** An account on a platform that is not an aoe4world profile (a Riot ID, a BattleTag…). */
export type PlatformAccount = { platform: PlatformId; externalId: string; label: string; verified: boolean };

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
    userId = await createUser(db, id.provider === "email" ? null : id.name);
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
    `SELECT u.id, ${publicNameSql("u")} AS name, u.username FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()`,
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

type Row = {
  game: string;
  profile_id: string | number;
  kind: Kind;
  name: string;
  steam_id: string | null;
  avatar: string | null;
  verified: boolean;
  platform: PlatformId | null;
  public_profile?: boolean;
};
const toAccount = (r: Row): GameAccount => ({
  game: r.game,
  profileId: Number(r.profile_id),
  kind: r.kind,
  name: r.name,
  steamId: r.steam_id,
  avatar: r.avatar,
  verified: r.verified,
  platform: r.platform,
  publicProfile: r.public_profile ?? false,
});

export async function gameAccounts(db: Db, userId: string): Promise<GameAccount[]> {
  const rows = await db.query<Row>(
    `SELECT game, profile_id, kind, name, steam_id, avatar, verified, platform, public_profile FROM game_accounts WHERE user_id = $1
     ORDER BY kind DESC, verified DESC, added_at`,
    [userId],
  );
  return rows.map(toAccount);
}

/** Adds or updates a game account. A verified "mine" is never downgraded by a later favorite. */
export async function saveGameAccount(
  db: Db,
  userId: string,
  a: Omit<GameAccount, "verified" | "platform"> & { verified?: boolean; platform?: PlatformId | null },
): Promise<void> {
  await db.query(
    `INSERT INTO game_accounts (user_id, game, profile_id, kind, name, steam_id, avatar, verified, platform)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (user_id, game, profile_id) DO UPDATE SET
       kind = CASE WHEN game_accounts.kind = 'mine' AND game_accounts.verified THEN 'mine' ELSE EXCLUDED.kind END,
       name = EXCLUDED.name,
       steam_id = COALESCE(EXCLUDED.steam_id, game_accounts.steam_id),
       avatar = COALESCE(EXCLUDED.avatar, game_accounts.avatar),
       verified = game_accounts.verified OR EXCLUDED.verified,
       platform = CASE WHEN game_accounts.verified THEN game_accounts.platform
                       ELSE COALESCE(EXCLUDED.platform, game_accounts.platform) END`,
    [userId, a.game, a.profileId, a.kind, a.name.slice(0, 60), a.steamId, a.avatar, a.verified ?? false, a.platform ?? null],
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

/** Opens (or closes) an own verified profile to search engines; nothing changes on other accounts. */
export async function setPublicProfile(db: Db, userId: string, game: string, profileId: number, on: boolean): Promise<void> {
  await db.query(`UPDATE game_accounts SET public_profile = $4 WHERE user_id = $1 AND game = $2 AND profile_id = $3 AND kind = 'mine' AND verified`, [
    userId,
    game,
    profileId,
    on,
  ]);
}

/** Whether the owner of this profile made it public: a verified own account with the box ticked. */
export async function isPublicProfile(db: Db, game: string, profileId: number): Promise<boolean> {
  const rows = await db.query(`SELECT 1 FROM game_accounts WHERE game = $1 AND profile_id = $2 AND kind = 'mine' AND verified AND public_profile LIMIT 1`, [game, profileId]);
  return rows.length > 0;
}

/** Every public profile of a game, for the sitemap. */
export async function publicProfileIds(db: Db, game: string): Promise<number[]> {
  const rows = await db.query<{ profile_id: string | number }>(
    `SELECT DISTINCT profile_id FROM game_accounts WHERE game = $1 AND kind = 'mine' AND verified AND public_profile ORDER BY profile_id`,
    [game],
  );
  return rows.map((r) => Number(r.profile_id));
}

export async function platformAccounts(db: Db, userId: string): Promise<PlatformAccount[]> {
  return db.query<PlatformAccount>(
    `SELECT platform, external_id AS "externalId", label, verified FROM platform_accounts WHERE user_id = $1
     ORDER BY verified DESC, added_at`,
    [userId],
  );
}

/** Adds or renames a platform account. Once verified, it stays verified. */
export async function savePlatformAccount(db: Db, userId: string, a: PlatformAccount): Promise<void> {
  await db.query(
    `INSERT INTO platform_accounts (user_id, platform, external_id, label, verified) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, platform, external_id) DO UPDATE SET
       label = EXCLUDED.label,
       verified = platform_accounts.verified OR EXCLUDED.verified`,
    [userId, a.platform, a.externalId, a.label.slice(0, 60), a.verified],
  );
}

export async function removePlatformAccount(db: Db, userId: string, platform: PlatformId, externalId: string): Promise<void> {
  await db.query(`DELETE FROM platform_accounts WHERE user_id = $1 AND platform = $2 AND external_id = $3`, [userId, platform, externalId]);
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
    `UPDATE email_tokens SET used_at = now() WHERE token_hash = $1 AND kind = 'login' AND used_at IS NULL AND expires_at > now()
     RETURNING email, link_to`,
    [hashToken(token)],
  );
  return row ? { email: row.email, linkTo: row.link_to } : null;
}

export const normalizeEmail = (raw: string): string | null => {
  const e = raw.trim().toLowerCase();
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(e) ? e : null;
};

export type WowCharacter = { region: string; realmSlug: string; name: string; level: number; cls: string; faction: string };

/** Replaces the WoW characters of a user with the ones just read from Battle.net (a region is replaced only when it came back). */
export async function saveWowCharacters(db: Db, userId: string, list: WowCharacter[]): Promise<void> {
  const regions = [...new Set(list.map((c) => c.region))];
  for (const r of regions) await db.query(`DELETE FROM wow_characters WHERE user_id = $1 AND region = $2`, [userId, r]);
  for (const c of list.slice(0, 200)) {
    await db.query(
      `INSERT INTO wow_characters (user_id, region, realm_slug, name, level, class, faction) VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (user_id, region, realm_slug, name) DO UPDATE SET level = EXCLUDED.level, class = EXCLUDED.class, faction = EXCLUDED.faction, updated_at = now()`,
      [userId, c.region, c.realmSlug, c.name.slice(0, 24), c.level, c.cls.slice(0, 40), c.faction.slice(0, 20)],
    );
  }
}

export async function wowCharacters(db: Db, userId: string): Promise<WowCharacter[]> {
  return db.query<WowCharacter>(
    `SELECT region, realm_slug AS "realmSlug", name, level, class AS cls, faction FROM wow_characters WHERE user_id = $1 ORDER BY level DESC, name`,
    [userId],
  );
}

export type WowFavorite = { href: string; label: string; sub: string };
const MAX_FAVS = 50;

/** Cleans a list coming from the browser: WoW pages only, bounded text, no duplicates, newest first as sent. */
export function cleanWowFavorites(list: unknown): WowFavorite[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: WowFavorite[] = [];
  for (const x of list as Partial<WowFavorite>[]) {
    if (!x || typeof x.href !== "string" || typeof x.label !== "string") continue;
    if (!/^\/wow\/(forever\/)?(personnage|guilde)\/[^\s?#]*$/.test(x.href) || x.href.length > 200 || seen.has(x.href)) continue;
    seen.add(x.href);
    out.push({ href: x.href, label: x.label.slice(0, 60), sub: typeof x.sub === "string" ? x.sub.slice(0, 60) : "" });
  }
  return out.slice(0, MAX_FAVS);
}

export async function wowFavorites(db: Db, userId: string): Promise<WowFavorite[]> {
  return db.query<WowFavorite>(`SELECT href, label, sub FROM wow_favorites WHERE user_id = $1 ORDER BY position`, [userId]);
}

/** Replaces the favourites of a user with the list the browser holds (already merged with the stored one). */
export async function saveWowFavorites(db: Db, userId: string, list: unknown): Promise<WowFavorite[]> {
  const clean = cleanWowFavorites(list);
  await db.query(`DELETE FROM wow_favorites WHERE user_id = $1`, [userId]);
  for (const [i, f] of clean.entries()) {
    await db.query(`INSERT INTO wow_favorites (user_id, href, label, sub, position) VALUES ($1, $2, $3, $4, $5)`, [userId, f.href, f.label, f.sub, i]);
  }
  return clean;
}
