import { getDb } from "@/core/db";
import { recordPvpDay } from "@/games/wow/pvp-history";
import { closeSeason, endedSeasons } from "@/core/predictions/season";

// Called every hour by the server cron (/etc/cron.d/1diff-saison) with "Authorization: Bearer $CRON_SECRET".
// Closes every season whose end has passed and that is not closed yet (first one: 1 January 2027 00:00 Paris, then each quarter).
// Does nothing the second time: it can be called again safely.
// It also starts the day's WoW PvP meta snapshot when it is missing (after the answer, a failure of one never touches the other),
// so a day without any visitor is still recorded.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorisé", { status: 401 });
  try {
    recordPvpDay();
  } catch (e) {
    console.error(e);
  }
  const db = await getDb().catch(() => null);
  if (!db) return Response.json({ error: "no database" }, { status: 503 });
  const closed: { season: string; players: number }[] = [];
  for (const s of endedSeasons()) {
    const players = await closeSeason(db, s.id, s.endsAt);
    if (players !== null) closed.push({ season: s.id, players });
  }
  console.log("pronostics seasons closed:", closed.length ? closed.map((c) => `${c.season} (${c.players} players)`).join(", ") : "none");
  return Response.json({ closed });
}
