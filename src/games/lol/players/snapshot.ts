import type { Db } from "@/core/db";
import { getAccount, getRanks } from "../riot/client";
import { recordRanks } from "./history";
import { isPlatform } from "../riot/regions";

/**
 * Riot never gives past seasons, so the history only exists from the first snapshot. The nightly cron saves the rank of the
 * accounts followed on 1DIFF (favorites first, then the latest searched), so the curve keeps growing even without a visit.
 * Capped: 2 Riot calls per account, the personal key allows 100 per 2 minutes.
 */
export async function snapshotKnownRanks(db: Db, limit = 25): Promise<{ done: number; failed: number }> {
  const rows = await db.query<{ platform: string; game_name: string; tag_line: string }>(
    `SELECT platform, game_name, tag_line FROM (
       SELECT platform, game_name, tag_line, 0 AS p, max(added_at) AS t FROM riot_favorites WHERE game = 'lol' GROUP BY 1, 2, 3
       UNION ALL
       SELECT platform, game_name, tag_line, 1 AS p, seen_at AS t FROM lol_players
     ) x ORDER BY p, t DESC LIMIT $1`,
    [limit * 2],
  );
  const seen = new Set<string>();
  let done = 0;
  let failed = 0;
  for (const r of rows) {
    const key = `${r.platform}/${r.game_name.toLowerCase()}#${r.tag_line.toLowerCase()}`;
    if (seen.has(key) || seen.size >= limit || !isPlatform(r.platform)) continue;
    seen.add(key);
    try {
      const account = await getAccount(r.platform, r.game_name, r.tag_line);
      if (!account) continue;
      await recordRanks(db, "lol", account.puuid, await getRanks(r.platform, account.puuid));
      done++;
    } catch {
      failed++;
      if (failed >= 3) break; // most likely the Riot limit: stop here, the next night continues
    }
  }
  return { done, failed };
}
