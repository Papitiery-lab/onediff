import { getDb } from "@/core/db";
import { getVersion, patchName } from "@/games/lol/data/ddragon";
import { collect, riotGet } from "@/games/lol/tierlist/collect";
import { addMatches, knownMatches } from "@/games/lol/tierlist/store";
import type { Platform } from "@/games/lol/riot/regions";
import { riotKey } from "@/games/lol/riot/client";

// Vercel Cron calls this route (vercel.json) with "Authorization: Bearer $CRON_SECRET".
// Each run adds a few thousand ranked games to the tier list counts.
export const maxDuration = 300;

/** Servers sampled: one per Riot region, so each has its own rate limit. */
const PLATFORMS: Platform[] = ["euw1", "kr", "na1"];
const BUDGET_MS = 240_000;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorisé", { status: 401 });
  const key = riotKey();
  if (!key) return Response.json({ skipped: "Pas de clé Riot" });
  const db = await getDb();
  if (!db) return Response.json({ skipped: "Pas de base de données" });

  const patch = patchName(await getVersion());
  const start = Date.now();
  const get = riotGet(key);
  const runs = await Promise.allSettled(
    PLATFORMS.map(async (platform) => {
      let added = 0;
      let games = 0;
      // Several rounds per server until the time budget is spent.
      while (Date.now() - start < BUDGET_MS - 20_000) {
        const r = await collect({
          platform,
          patch,
          get,
          known: (ids) => knownMatches(db, ids),
          deadline: start + BUDGET_MS,
          now: Date.now(),
        });
        games += r.matches.length;
        added += await addMatches(db, r.matches, patch);
        if (r.matches.length === 0) break;
      }
      return { platform, games, added };
    }),
  );
  const report = runs.map((r, i) =>
    r.status === "fulfilled" ? r.value : { platform: PLATFORMS[i], error: String((r.reason as Error)?.message ?? r.reason) },
  );
  console.log("tier list", patch, JSON.stringify(report));
  return Response.json({ patch, seconds: Math.round((Date.now() - start) / 1000), report });
}
