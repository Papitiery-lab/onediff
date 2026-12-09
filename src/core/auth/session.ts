import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The player's linked game accounts, kept in a signed cookie (no database yet).
 *
 * - steam: accounts proven by a Steam sign-in (OpenID), with the aoe4world profile found for them;
 * - manual: aoe4world profiles typed in by the player (Xbox, PlayStation…), not verified.
 *
 * The signature (HMAC-SHA256 with SESSION_SECRET) stops anyone from forging a "verified" account.
 */

export type SteamAccount = { steamId: string; profileId: number | null; name: string; avatar?: string };
export type ManualAccount = { profileId: number; name: string };
export type Session = { steam: SteamAccount[]; manual: ManualAccount[] };

export const SESSION_COOKIE = "rl_session";
/** Short-lived cookie tying Steam's answer to the sign-in this browser started. */
export const STATE_COOKIE = "rl_steam_state";
export const MAX_ACCOUNTS = 10;
export const EMPTY: Session = { steam: [], manual: [] };

/** The signing secret, or null when sign-in is not configured. A fixed one is used in development. */
export function secret(): string | null {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  return process.env.NODE_ENV === "production" ? null : "dev-only-secret-not-for-production-use";
}

const sign = (data: string, key: string) => createHmac("sha256", key).update(data).digest("base64url");

/** Lifetime of the signed cookie, also written inside it: the signature then covers the expiry, not just the browser's maxAge. */
export const SESSION_TTL_MS = 365 * 24 * 60 * 60 * 1000;

export function encode(session: Session, key: string, now = Date.now()): string {
  const data = Buffer.from(JSON.stringify({ ...session, exp: now + SESSION_TTL_MS })).toString("base64url");
  return `${data}.${sign(data, key)}`;
}

/** Cookies written before the expiry existed carry none and stay valid until their next rewrite. */
export function decode(value: string | undefined, key: string, now = Date.now()): Session {
  if (!value) return EMPTY;
  const [data, mac] = value.split(".");
  if (!data || !mac) return EMPTY;
  const expected = Buffer.from(sign(data, key));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return EMPTY;
  try {
    const raw = JSON.parse(Buffer.from(data, "base64url").toString()) as Partial<Session> & { exp?: unknown };
    if (typeof raw.exp === "number" && raw.exp <= now) return EMPTY;
    return {
      steam: Array.isArray(raw.steam) ? raw.steam.slice(0, MAX_ACCOUNTS) : [],
      manual: Array.isArray(raw.manual) ? raw.manual.slice(0, MAX_ACCOUNTS) : [],
    };
  } catch {
    return EMPTY;
  }
}

export function addSteam(s: Session, account: SteamAccount): Session {
  const steam = [...s.steam.filter((a) => a.steamId !== account.steamId), account].slice(-MAX_ACCOUNTS);
  // A profile proven by Steam no longer needs its unverified copy.
  const manual = s.manual.filter((m) => m.profileId !== account.profileId);
  return { steam, manual };
}

export function addManual(s: Session, account: ManualAccount): Session {
  if (s.steam.some((a) => a.profileId === account.profileId) || s.manual.some((m) => m.profileId === account.profileId)) return s;
  return { ...s, manual: [...s.manual, account].slice(-MAX_ACCOUNTS) };
}

export function removeAccount(s: Session, ref: { steamId?: string; profileId?: number }): Session {
  return {
    steam: s.steam.filter((a) => !ref.steamId || a.steamId !== ref.steamId),
    manual: s.manual.filter((m) => ref.steamId || m.profileId !== ref.profileId),
  };
}

/** aoe4world profile ids of every linked account, verified first. */
export function profileIds(s: Session): number[] {
  const ids = [...s.steam.map((a) => a.profileId), ...s.manual.map((m) => m.profileId)];
  return [...new Set(ids.filter((id): id is number => typeof id === "number"))];
}

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_TTL_MS / 1000,
};
