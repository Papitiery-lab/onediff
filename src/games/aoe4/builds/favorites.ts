import type { Db } from "@/core/db";
import { isUserBuildId } from "./user-builds";

/**
 * Favourite builds (Martin, 23/12, after aoe4guides): a heart on a build keeps it on the player's account, whatever
 * its origin (aoe4guides, a build written on 1DIFF from a video, a build of the editor). The civ and the title are
 * kept with it so the list needs no other read; the overlay puts the favourites of the civ being played first.
 */
export const MAX_FAVORITES = 100;
/** Links read at once when the player brings favourites from elsewhere. */
export const MAX_IMPORT = 20;

export type Favorite = { id: string; civ: string; title: string };

const ID = /^[A-Za-z0-9_-]{6,40}$/;

/** A build id, from the id itself or from a build link of aoe4guides.com or of 1DIFF; null for anything else. */
export function buildIdFrom(input: string): string | null {
  const s = input.trim();
  if (ID.test(s)) return s;
  const m = s.match(/^https?:\/\/(?:www\.)?(?:aoe4guides\.com|onediff\.app)\/(?:(?:fr|en)\/)?(?:aoe4\/)?builds\/([A-Za-z0-9_-]{6,40})(?:[/?#].*)?$/);
  return m ? m[1] : null;
}

/** Every build id found in a pasted text (one link per line, or separated by spaces or commas), each once, in order. */
export function buildIdsIn(text: string): string[] {
  const ids = String(text ?? "").split(/[\s,;]+/).map(buildIdFrom).filter((x): x is string => x !== null);
  return [...new Set(ids)].slice(0, MAX_IMPORT);
}

export async function isFavorite(db: Db, userId: string, id: string): Promise<boolean> {
  return (await db.query(`SELECT 1 FROM build_favorites WHERE user_id = $1 AND build_id = $2`, [userId, id])).length > 0;
}

/** Adds a favourite (again changes nothing); false when the id is not a build id or the list is full. */
export async function addFavorite(db: Db, userId: string, f: Favorite): Promise<boolean> {
  if (!ID.test(f.id) && !isUserBuildId(f.id)) return false;
  if (await isFavorite(db, userId, f.id)) return true;
  const [{ n }] = await db.query<{ n: number | string }>(`SELECT count(*) AS n FROM build_favorites WHERE user_id = $1`, [userId]);
  if (Number(n) >= MAX_FAVORITES) return false;
  await db.query(
    `INSERT INTO build_favorites (user_id, build_id, civ, title) VALUES ($1, $2, $3, $4) ON CONFLICT (user_id, build_id) DO NOTHING`,
    [userId, f.id, f.civ.slice(0, 8), f.title.slice(0, 120)],
  );
  return true;
}

export async function removeFavorite(db: Db, userId: string, id: string): Promise<void> {
  await db.query(`DELETE FROM build_favorites WHERE user_id = $1 AND build_id = $2`, [userId, id]);
}

/** The player's favourites, last added first; one civilization only when `civ` is given. */
export async function myFavorites(db: Db, userId: string, civ?: string): Promise<Favorite[]> {
  const rows = await db.query<{ build_id: string; civ: string; title: string }>(
    `SELECT build_id, civ, title FROM build_favorites WHERE user_id = $1 AND ($2::text IS NULL OR civ = $2) ORDER BY created_at DESC, build_id LIMIT $3`,
    [userId, civ ?? null, MAX_FAVORITES],
  );
  return rows.map((r) => ({ id: r.build_id, civ: r.civ, title: r.title }));
}
