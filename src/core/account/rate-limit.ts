import { getDb, type Db } from "@/core/db";
import { allow, record } from "./credentials";

/** The caller's address as Vercel forwards it. */
export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim();
}

/**
 * True when `key` has already done `max` calls in the last `minutes` (the call is refused);
 * otherwise counts this call. Without a database, or if it fails, nothing is limited: a
 * limiter must never take a page down.
 */
export async function throttled(db: Db | null, key: string, max: number, minutes: number): Promise<boolean> {
  if (!db) return false;
  try {
    if (!(await allow(db, key, max, minutes))) return true;
    await record(db, key);
    return false;
  } catch {
    return false;
  }
}

export const tooMany = (body: object = { error: "rate-limited" }) =>
  Response.json(body, { status: 429, headers: { "Cache-Control": "private, no-store", "Retry-After": "60" } });

/** Rate-limits a public route by address; returns the 429 response to send, or null to go on. */
export async function limitByIp(req: Request, bucket: string, max: number, minutes = 1, body?: object): Promise<Response | null> {
  return (await throttled(await getDb().catch(() => null), `${bucket}:${clientIp(req)}`, max, minutes)) ? tooMany(body) : null;
}
