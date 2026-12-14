import { civStatsFrom } from "@/games/aoe4/aoe4world/cumulative";
import { getMapStats } from "@/games/aoe4/aoe4world/client";
import { PLUS_LEVELS } from "@/games/aoe4/aoe4world/stats";

// Called every hour by the server cron (/etc/cron.d/1diff-chauffe) with "Authorization: Bearer $CRON_SECRET".
// Reads the civilization and map stats of the tier list for every league, so the cache is never cold when a visitor
// opens /aoe4 or /aoe4/civilisations (audit 14/12: 1.7 s on the home page when the numbers had to be fetched).
export const maxDuration = 120;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorisé", { status: 401 });
  const started = Date.now();
  let ok = 0;
  let failed = 0;
  const count = (r: PromiseSettledResult<unknown>) => (r.status === "fulfilled" ? ok++ : failed++);
  // One league at a time: aoe4world asked us to go easy on it.
  for (const level of PLUS_LEVELS) count((await Promise.allSettled([civStatsFrom("rm_solo", level)]))[0]);
  count((await Promise.allSettled([getMapStats("rm_solo")]))[0]);
  return Response.json({ ok, failed, ms: Date.now() - started });
}
