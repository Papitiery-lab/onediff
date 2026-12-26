import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";

/**
 * The proxy used to let in anyone who carried a cookie named 1diff_sid, real or made up, and only the layouts checked the session
 * afterwards: the pages of the members' games (LoL, TFT, Dofus) were then built and their static parts sent to a visitor with a
 * fake cookie. Here the session is looked up before the page is rendered. One small query per cookie, kept in memory for a minute
 * (a real session) or a few seconds (an unknown one), so a visit and its prefetches cost one lookup.
 *
 * Without a database (local development) every cookie is accepted, as everywhere else. If the lookup itself fails (network blip),
 * the visitor is let through: the layouts still verify the session, and a database hiccup must not lock out every member.
 */
const KEEP_VALID_MS = 60_000;
const KEEP_UNKNOWN_MS = 15_000;
const MAX_ENTRIES = 5000;

const cache = new Map<string, { ok: boolean; until: number }>();
let sql: ReturnType<typeof neon> | null | undefined;

const hashToken = (token: string) => createHash("sha256").update(token).digest("base64url");

export async function sessionIsValid(token: string): Promise<boolean> {
  const url = process.env.DATABASE_URL;
  if (!url) return true;
  const key = hashToken(token);
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && hit.until > now) return hit.ok;
  try {
    sql ??= neon(url);
    const rows = (await sql.query(`SELECT 1 FROM sessions WHERE token_hash = $1 AND expires_at > now() LIMIT 1`, [key])) as unknown[];
    const ok = rows.length > 0;
    if (cache.size >= MAX_ENTRIES) {
      for (const [k, v] of cache) if (v.until <= now) cache.delete(k);
      if (cache.size >= MAX_ENTRIES) cache.clear();
    }
    cache.set(key, { ok, until: now + (ok ? KEEP_VALID_MS : KEEP_UNKNOWN_MS) });
    return ok;
  } catch (err) {
    console.error("session check", err);
    return true;
  }
}

/** For tests. */
export function resetSessionCheck(): void {
  cache.clear();
  sql = undefined;
}
