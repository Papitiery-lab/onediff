import { toId } from "@/games/pokemon/dex";
import { presetFor } from "@/games/pokemon/presets";
import { getMeta } from "@/games/pokemon/stats/client";

/** The usual set of a Pokémon (ranked ladder statistics), for the battle simulator and the opponents of "Mes résultats". */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const meta = await getMeta();
  const preset = presetFor(id, meta?.mons.find((m) => toId(m.name) === id));
  if (!preset) return Response.json({ preset: null }, { status: 404 });
  return Response.json({ preset }, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
