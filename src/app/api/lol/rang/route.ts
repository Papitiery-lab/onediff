import { getRanks, hasRiotKey, RiotError } from "@/games/lol/riot/client";
import { isPlatform } from "@/games/lol/riot/regions";

/** Rank of one player in solo/duo or flex, for the little rank tags of a game (loaded when the game is opened). */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const platform = u.searchParams.get("platform");
  const puuid = u.searchParams.get("puuid") ?? "";
  const flex = u.searchParams.get("queue") === "flex";
  if (!isPlatform(platform) || !/^[\w-]{60,100}$/.test(puuid) || !hasRiotKey()) return Response.json({ rank: null });
  try {
    const e = (await getRanks(platform, puuid)).find((r) => r.queueType === (flex ? "RANKED_FLEX_SR" : "RANKED_SOLO_5x5"));
    return Response.json({ rank: e ? { tier: e.tier, division: e.rank, lp: e.leaguePoints } : null }, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch (e) {
    if (e instanceof RiotError) return Response.json({ rank: null });
    throw e;
  }
}
