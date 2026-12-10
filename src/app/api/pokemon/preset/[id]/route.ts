import { toId } from "@/games/pokemon/dex";
import { presetFromMeta } from "@/games/pokemon/presets";
import { speciesById } from "@/games/pokemon/dex";
import { getMeta } from "@/games/pokemon/stats/client";

/** The usual set of a Pokémon (ranked ladder statistics), for the battle simulator and the opponents of "Mes résultats". */
/** `?full=1`: with the support attacks too (Protect, Fake Out, Trick Room…), for the team builder. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const meta = await getMeta();
  const sp = speciesById(id);
  const full = new URL(req.url).searchParams.get("full") === "1";
  const preset = sp ? presetFromMeta(sp, meta?.mons.find((m) => toId(m.name) === id), { support: full }) : null;
  if (!preset) return Response.json({ preset: null }, { status: 404 });
  return Response.json({ preset }, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
