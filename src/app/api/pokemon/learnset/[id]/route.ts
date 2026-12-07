import learnsets from "@/games/pokemon/data/learnsets.json";

/** The attacks a Pokémon can learn in Champions, for the team builder (the full table is too heavy to ship with the page). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const list = (learnsets as Record<string, string[]>)[id];
  if (!list) return Response.json({ moves: [] }, { status: 404 });
  return Response.json({ moves: list }, { headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } });
}
