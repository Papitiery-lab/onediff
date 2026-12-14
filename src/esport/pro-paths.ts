import { proLeaderboard } from "./pros";

/**
 * Game accounts of the pros that have an e-sport sheet (top of aoe4world's tournament ranking). Only these profiles are
 * open to search engines: they are public figures whose names people search; ordinary players stay out (Martin, 14/12).
 */
export async function proProfileIds(pages = 2): Promise<number[]> {
  try {
    const ids: number[] = [];
    for (let p = 1; p <= pages; p++) {
      const r = await proLeaderboard(p);
      for (const row of r?.rows ?? []) if (row.profileId) ids.push(row.profileId);
      if (!r?.next) break;
    }
    return [...new Set(ids)];
  } catch {
    return [];
  }
}
