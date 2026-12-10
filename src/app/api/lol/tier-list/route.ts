import { runCollection } from "@/games/lol/tierlist/run";

// Vercel Cron calls this route (vercel.json) with "Authorization: Bearer $CRON_SECRET".
// Each run adds a few thousand ranked games to the tier list counts.
export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorisé", { status: 401 });
  const r = await runCollection(240_000);
  console.log("tier list", JSON.stringify(r));
  return Response.json(r);
}
