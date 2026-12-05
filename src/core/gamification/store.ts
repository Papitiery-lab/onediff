import type { Db } from "@/core/db";

/**
 * Badges kept in the 1DIFF account, for every game. Each badge holds the last step reached
 * ("gold-1" for a mastery, "on" for a style badge). Comparing what the player has now with
 * what is stored tells what is new (to celebrate) and what was lost (to win back).
 */

/** Current state of every badge: its step, or null when not held right now. */
export type BadgeSnapshot = Map<string, string | null>;

export type BadgeChange = { badge: string; step: string; previous: string | null };
export type SyncResult = {
  /** First sync for this game: everything held now is the starting collection, not news. */
  first: boolean;
  gained: BadgeChange[];
  lost: BadgeChange[];
};

type Row = { badge: string; step: string; lost_at: string | null };

export async function syncBadges(db: Db, userId: string, game: string, now: BadgeSnapshot): Promise<SyncResult> {
  const rows = await db.query<Row>(`SELECT badge, step, lost_at FROM user_badges WHERE user_id = $1 AND game = $2`, [userId, game]);
  const stored = new Map(rows.map((r) => [r.badge, r]));
  const gained: BadgeChange[] = [];
  const lost: BadgeChange[] = [];

  for (const [badge, step] of now) {
    const row = stored.get(badge);
    if (step !== null && (!row || row.step !== step || row.lost_at !== null)) {
      gained.push({ badge, step, previous: row && row.lost_at === null ? row.step : null });
      await db.query(
        `INSERT INTO user_badges (user_id, game, badge, step) VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, game, badge) DO UPDATE SET step = $4, earned_at = now(), lost_at = NULL`,
        [userId, game, badge, step],
      );
    } else if (step === null && row && row.lost_at === null) {
      lost.push({ badge, step: row.step, previous: row.step });
      await db.query(`UPDATE user_badges SET lost_at = now() WHERE user_id = $1 AND game = $2 AND badge = $3`, [userId, game, badge]);
    }
  }
  return { first: rows.length === 0, gained, lost };
}
