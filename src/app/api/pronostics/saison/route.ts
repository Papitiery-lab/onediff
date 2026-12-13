import { getDb } from "@/core/db";
import { closeSeason, SEASON } from "@/core/predictions/season";

// Called by the server cron (/etc/cron.d/1diff-saison) with "Authorization: Bearer $CRON_SECRET".
// Does nothing before 1 January 2027 00:00 Paris, and nothing the second time: it can be called again safely.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorisé", { status: 401 });
  const db = await getDb().catch(() => null);
  if (!db) return Response.json({ error: "no database" }, { status: 503 });
  const players = await closeSeason(db, SEASON.id, SEASON.endsAt);
  console.log("pronostics season", SEASON.id, players === null ? "not closed (too early or already done)" : `closed, ${players} players archived`);
  return Response.json({ season: SEASON.id, closed: players !== null, players });
}
