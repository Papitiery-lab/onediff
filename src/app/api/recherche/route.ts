import { limitByIp } from "@/core/account/rate-limit";
import { searchPlayers } from "@/games/aoe4/aoe4world/client";
import { forgivingPlayerSearch } from "@/games/aoe4/aoe4world/forgiving-search";

export type SearchHit = { game: "aoe4" | "lol"; name: string; href: string; detail: string | null };

/** Profiles matching a name, in every game 1DIFF reads. LoL joins when the Riot key is there. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 3) return Response.json({ hits: [] });
  const limited = await limitByIp(req, "api:recherche", 30, 1, { hits: [] });
  if (limited) return limited;
  const hits: SearchHit[] = [];
  try {
    const players = await forgivingPlayerSearch(q, searchPlayers);
    const lower = q.toLowerCase();
    const rank = (name: string) => (name.toLowerCase() === lower ? 0 : name.toLowerCase().startsWith(lower) ? 1 : 2);
    const sorted = [...players].sort(
      (a, b) => rank(a.name) - rank(b.name) || (b.last_game_at ?? "").localeCompare(a.last_game_at ?? ""),
    );
    for (const p of sorted.slice(0, 6))
      hits.push({ game: "aoe4", name: p.name, href: `/aoe4/joueurs/${p.profile_id}`, detail: p.country?.toUpperCase() ?? null });
  } catch (e) {
    console.error(e);
  }
  return Response.json({ hits });
}
