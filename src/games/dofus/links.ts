import { createHash, randomInt } from "node:crypto";
import type { Db } from "@/core/db";
import { isLinkCode, LINK_CODE_LENGTH } from "./link-code";
import { decodeBuild, encodeBuild } from "./model";

/** Letters and digits nobody mixes up when a link is read aloud or typed: no 0/O, 1/l/I. */
const LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz";
const newCode = () => Array.from({ length: LINK_CODE_LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join("");

/** The build of a long link, read and written again by us: whatever else was in the text is gone. Null when it is not a build. */
function cleaned(data: unknown): string | null {
  if (typeof data !== "string" || !data || data.length > 8000) return null;
  const b = decodeBuild(data, "link");
  return b && encodeBuild(b);
}

/** The short code of a build for this player: the one it already has, or a new one. Null when `data` is not a build. */
export async function linkFor(db: Db, userId: string, data: unknown, make: () => string = newCode): Promise<string | null> {
  const text = cleaned(data);
  if (!text) return null;
  const hash = createHash("sha256").update(text).digest("hex");
  for (let i = 0; i < 5; i++) {
    await db.query(`INSERT INTO dofus_links (code, user_id, hash, data) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`, [make(), userId, hash, text]);
    const [row] = await db.query<{ code: string }>(`SELECT code FROM dofus_links WHERE user_id = $1 AND hash = $2`, [userId, hash]);
    // Nothing written and nothing found: the code was taken by another build, another one is drawn.
    if (row) return row.code;
  }
  throw new Error("no free link code");
}

/** The build behind a short code, as a long link carries it, or null. */
export async function linkData(db: Db, code: string): Promise<string | null> {
  if (!isLinkCode(code)) return null;
  const [row] = await db.query<{ data: string }>(`SELECT data FROM dofus_links WHERE code = $1`, [code]);
  return row?.data ?? null;
}
