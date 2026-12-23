import type { Db } from "@/core/db";
import type { GameRead } from "./game-read";

/** Stored reads of finished games (table aoe4_game_reads), one row per player and game, kept with the version that computed it. */

/**
 * A game known to have no read for good (no summary at aoe4world long after it ended): kept as a row too, so it is not
 * asked again at every visit (23/12: one such game made each visit wait).
 */
export const NO_READ = "none" as const;

export const readKey = (profileId: number, gameId: number) => `${profileId}:${gameId}`;

/** The stored reads of these games at this version, by `readKey`. One query, whatever the number of games. */
export async function storedReads(db: Db, pairs: { profileId: number; gameId: number }[], version: number): Promise<Map<string, GameRead | typeof NO_READ>> {
  const out = new Map<string, GameRead | typeof NO_READ>();
  if (pairs.length === 0) return out;
  const rows = await db.query<{ profile_id: string | number; game_id: string | number; data: GameRead | { none: true } | string }>(
    `SELECT r.profile_id, r.game_id, r.data FROM aoe4_game_reads r
     JOIN unnest($1::bigint[], $2::bigint[]) AS w(profile_id, game_id) ON w.profile_id = r.profile_id AND w.game_id = r.game_id
     WHERE r.version = $3`,
    [pairs.map((p) => p.profileId), pairs.map((p) => p.gameId), version],
  );
  for (const r of rows) {
    const data = (typeof r.data === "string" ? JSON.parse(r.data) : r.data) as GameRead | { none: true };
    out.set(readKey(Number(r.profile_id), Number(r.game_id)), "none" in data ? NO_READ : data);
  }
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

/** Remembers that a game has no read at this version. */
export async function saveNoRead(db: Db, profileId: number, gameId: number, version: number): Promise<void> {
  await db.query(
    `INSERT INTO aoe4_game_reads (profile_id, game_id, version, data) VALUES ($1, $2, $3, $4)
     ON CONFLICT (profile_id, game_id) DO UPDATE SET version = EXCLUDED.version, data = EXCLUDED.data, saved_at = now()`,
    [profileId, gameId, version, JSON.stringify({ none: true })],
  );
}
