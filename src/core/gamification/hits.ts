import type { Db } from "@/core/db";

/**
 * Games that counted toward a tiered badge, kept in the 1DIFF account (every game uses it).
 * A badge's count is its number of rows: it only grows, and a game is counted once.
 */
export type BadgeHit = { badge: string; gameId: number; profileId: number; playedAt: string };

export async function recordHits(db: Db, userId: string, game: string, hits: BadgeHit[]): Promise<void> {
  if (hits.length === 0) return;
  const values: unknown[] = [userId, game];
  const rows = hits.map((h, i) => {
    values.push(h.badge, h.gameId, h.profileId, h.playedAt);
    const k = 3 + i * 4;
    return `($1, $2, $${k}, $${k + 1}, $${k + 2}, $${k + 3})`;
  });
  await db.query(
    `INSERT INTO badge_hits (user_id, game, badge, game_id, profile_id, played_at) VALUES ${rows.join(", ")} ON CONFLICT DO NOTHING`,
    values,
  );
}

/** Count of each badge on these accounts. */
export async function countHits(db: Db, userId: string, game: string, profileIds: number[]): Promise<Map<string, number>> {
  const rows = await db.query<{ badge: string; n: string | number }>(
    `SELECT badge, count(*) AS n FROM badge_hits WHERE user_id = $1 AND game = $2 AND profile_id = ANY($3::bigint[]) GROUP BY badge`,
    [userId, game, profileIds],
  );
  return new Map(rows.map((r) => [r.badge, Number(r.n)]));
}
