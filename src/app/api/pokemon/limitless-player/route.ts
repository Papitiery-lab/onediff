import { getPlayerSummary } from "@/games/pokemon/limitless/player-client";

/** A player's results in the latest Limitless VGC tournaments: `?name=` is the Limitless username or display name. */
export async function GET(req: Request) {
  const name = (new URL(req.url).searchParams.get("name") ?? "").trim().slice(0, 40);
  if (name.length < 2) return Response.json({ summary: null }, { status: 400 });
  const summary = await getPlayerSummary(name);
  return Response.json({ summary }, { status: summary ? 200 : 404, headers: { "Cache-Control": "public, max-age=600, s-maxage=3600" } });
}
