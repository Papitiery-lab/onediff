import { summaryOrMissing } from "@/games/aoe4/aoe4world/client";
import { getUnitCosts } from "@/games/aoe4/data/counters";
import { unitCosts } from "@/games/aoe4/analysis/economy";
import { playerLadders } from "@/games/aoe4/ladder";
import { previewOf } from "@/games/aoe4/analysis/preview";

/**
 * What a history row shows once unfolded (Martin, 06/12): score and army value curves and a short
 * table per player. Read from the cached aoe4world summary, only when a row is opened.
 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const p = Number(sp.get("p"));
  const g = Number(sp.get("g"));
  if (!Number.isInteger(p) || !Number.isInteger(g) || p <= 0 || g <= 0) return Response.json({ error: "params" }, { status: 400 });
  const [summary, units] = await Promise.all([summaryOrMissing(p, g).catch(() => null), getUnitCosts().catch(() => null)]);
  if (!summary) return Response.json({ error: "missing" }, { status: 404 });
  const preview = previewOf(summary, units ? unitCosts(units) : undefined);
  const ladders = Object.fromEntries(await playerLadders(preview.rows.map((r) => r.profileId)));
  return Response.json({ ...preview, ladders }, {
    headers: { "Cache-Control": "public, max-age=1800" },
  });
}
