import type { Db } from "@/core/db";

/**
 * A player's games per civilization at a given time (table aoe4_civ_counts). Counting asks aoe4world one small request
 * per civilization (7 s for 25): kept here, it is asked once, then topped up with the games played since.
 */
export type CivCount = { asOf: string; counts: [string, number][] };

export async function storedCivCount(db: Db, profileId: number): Promise<CivCount | null> {
  const rows = await db.query<{ as_of: string | Date; counts: [string, number][] | string }>(`SELECT as_of, counts FROM aoe4_civ_counts WHERE profile_id = $1`, [profileId]);
  const r = rows[0];
  if (!r) return null;
  return { asOf: new Date(r.as_of).toISOString(), counts: typeof r.counts === "string" ? JSON.parse(r.counts) : r.counts };
}

/** Keeps a count; an older one never replaces a newer one. */
export async function saveCivCount(db: Db, profileId: number, count: CivCount): Promise<void> {
  await db.query(
    `INSERT INTO aoe4_civ_counts (profile_id, as_of, counts) VALUES ($1, $2, $3)
     ON CONFLICT (profile_id) DO UPDATE SET as_of = EXCLUDED.as_of, counts = EXCLUDED.counts WHERE aoe4_civ_counts.as_of < EXCLUDED.as_of`,
    [profileId, count.asOf, JSON.stringify(count.counts)],
  );
}

/** A stored count is counted again after this long, or sooner when the latest games no longer reach back to it. */
export const COUNT_MAX_AGE_MS = 14 * 86_400_000;

/**
 * Whether a stored count must be taken again: too old, or the list of latest games (full, newest first) starts after it,
 * so games played in between would be missed by the top-up.
 */
export function countIsStale(asOf: string, recentStarts: string[], listSize: number, now: number): boolean {
  const at = new Date(asOf).getTime();
  if (now - at > COUNT_MAX_AGE_MS) return true;
  return recentStarts.length >= listSize && recentStarts.every((s) => new Date(s).getTime() > at);
}
