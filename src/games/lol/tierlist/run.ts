import { getDb } from "@/core/db";
import { getVersion, patchName } from "../data/ddragon";
import { riotKey } from "../riot/client";
import type { Platform } from "../riot/regions";
import { collect, riotGet } from "./collect";
import { addMatches, knownMatches } from "./store";

/** Servers sampled: one per Riot region, so each has its own rate limit. */
export const TIER_PLATFORMS: Platform[] = ["euw1", "kr", "na1"];

/** One collection run: rounds of ranked games per server until the time budget is spent. */
export async function runCollection(budgetMs: number, platforms: Platform[] = TIER_PLATFORMS) {
  const key = riotKey();
  if (!key) return { skipped: "Pas de clé Riot" } as const;
  const db = await getDb();
  if (!db) return { skipped: "Pas de base de données" } as const;
  const patch = patchName(await getVersion());
  const start = Date.now();
  const get = riotGet(key);
  const runs = await Promise.allSettled(
    platforms.map(async (platform) => {
      let added = 0;
      let games = 0;
      while (Date.now() - start < budgetMs - 20_000) {
        const r = await collect({ platform, patch, get, known: (ids) => knownMatches(db, ids), deadline: start + budgetMs, now: Date.now() });
        games += r.matches.length;
        added += await addMatches(db, r.matches, patch);
        // Saved round by round: a limit hit loses nothing, and the next run resumes (known games are skipped).
        if (r.limited) return { platform, games, added, limited: true };
        if (r.matches.length === 0) break;
      }
      return { platform, games, added };
    }),
  );
  const report = runs.map((r, i) => (r.status === "fulfilled" ? r.value : { platform: platforms[i], error: String((r.reason as Error)?.message ?? r.reason) }));
  return { patch, seconds: Math.round((Date.now() - start) / 1000), report } as const;
}

let lastKick = 0;
/** Starts a short collection in the background when the tier list is still empty (once every 10 minutes per server instance). */
export function kickCollection(after: (f: () => Promise<unknown>) => void) {
  const now = Date.now();
  if (now - lastKick < 10 * 60_000) return;
  lastKick = now;
  after(() => runCollection(55_000, ["euw1"]).catch((e) => console.error(e)));
}
