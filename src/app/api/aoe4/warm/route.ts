import { isCalendarGame, loadTournament, ongoingTournaments, PRED_GAMES } from "@/core/predictions/games";
import { warmVideos } from "@/core/youtube/all-videos";
import { civStatsFrom } from "@/games/aoe4/aoe4world/cumulative";
import { getMapStats } from "@/games/aoe4/aoe4world/client";
import { PLUS_LEVELS } from "@/games/aoe4/aoe4world/stats";
import { PVP_BRACKETS } from "@/games/wow/blizzard";
import { getPvpSpecUsage } from "@/games/wow/pvp";

// Called every hour by the server cron (/etc/cron.d/1diff-chauffe) with "Authorization: Bearer $CRON_SECRET".
// Reads what the slowest pages wait for, so the cache is never cold when a visitor arrives (audit 14-16/12): the AoE IV
// tier list (1.7 to 8 s cold), the open pronostics matches (4 to 6 s), the creator videos (2.7 s) and the WoW PvP ladders (13 s).
export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorisé", { status: 401 });
  const started = Date.now();
  const done: Record<string, number> = {};
  const failed: string[] = [];
  const step = async (name: string, job: () => Promise<unknown>) => {
    try {
      await job();
      done[name] = Date.now() - started;
    } catch {
      failed.push(name);
    }
  };
  // One thing at a time: aoe4world and the others asked us to go easy on them.
  for (const level of PLUS_LEVELS) await step(`aoe4:${level}`, () => civStatsFrom("rm_solo", level));
  await step("aoe4:maps", () => getMapStats("rm_solo"));
  await step("videos", warmVideos);
  for (const game of PRED_GAMES) {
    if (isCalendarGame(game)) continue;
    await step(`pronostics:${game}`, async () => {
      for (const id of await ongoingTournaments(game)) await loadTournament(game, id);
    });
  }
  for (const bracket of PVP_BRACKETS) await step(`wow:${bracket}`, () => getPvpSpecUsage(bracket));
  return Response.json({ done: Object.keys(done).length, failed, ms: Date.now() - started });
}
