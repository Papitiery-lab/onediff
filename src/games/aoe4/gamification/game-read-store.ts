import type { Db } from "@/core/db";
import type { GameRead } from "./game-read";

/** Stored reads of finished games (table aoe4_game_reads), one row per player and game, kept with the version that computed it. */

export const readKey = (profileId: number, gameId: number) => `${profileId}:${gameId}`;

/** The stored reads of these games at this version, by `readKey`. One query, whatever the number of games. */
export async function storedReads(db: Db, pairs: { profileId: number; gameId: number }[], version: number): Promise<Map<string, GameRead>> {
  const out = new Map<string, GameRead>();
  if (pairs.length === 0) return out;
  const rows = await db.query<{ profile_id: string | number; game_id: string | number; data: GameRead | string }>(
    `SELECT r.profile_id, r.game_id, r.data FROM aoe4_game_reads r
     JOIN unnest($1::bigint[], $2::bigint[]) AS w(profile_id, game_id) ON w.profile_id = r.profile_id AND w.game_id = r.game_id
     WHERE r.version = $3`,
    [pairs.map((p) => p.profileId), pairs.map((p) => p.gameId), version],
  );
  for (const r of rows) out.set(readKey(Number(r.profile_id), Number(r.game_id)), typeof r.data === "string" ? (JSON.parse(r.data) as GameRead) : r.data);
  return out;
}

/** Keeps a read; a row of an older version is replaced. */
export async function saveRead(db: Db, profileId: number, gameId: number, version: number, read: GameRead): Promise<void> {
  await db.query(
    `INSERT INTO aoe4_game_reads (profile_id, game_id, version, data) VALUES ($1, $2, $3, $4)
     ON CONFLICT (profile_id, game_id) DO UPDATE SET version = EXCLUDED.version, data = EXCLUDED.data, saved_at = now()`,
    [profileId, gameId, version, JSON.stringify(read)],
  );
}
