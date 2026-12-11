import { getTalentTree } from "@/games/wow/blizzard";
import { SPEC_ID_LIST } from "@/games/wow/classes";

/**
 * The texts of every talent of a spec, by talent id. The talent grids no longer carry them in the page (about 40 KB of text per tree, sent three times):
 * a grid asks for them the first time a node is tapped. Only the known spec ids are served, and the answer is the same for everyone.
 */
export async function GET(req: Request, ctx: { params: Promise<{ spec: string }> }) {
  const id = Number((await ctx.params).spec);
  if (!SPEC_ID_LIST.includes(id)) return Response.json({}, { status: 404 });
  const lang = new URL(req.url).searchParams.get("lang") === "en" ? "en_GB" : "fr_FR";
  const tree = await getTalentTree(id, lang, "eu");
  if (!tree) return Response.json({}, { status: 503, headers: { "Cache-Control": "no-store" } });
  const out: Record<number, string> = {};
  for (const n of [...tree.classNodes, ...tree.specNodes]) for (const t of n.talents) if (t.desc) out[t.id] = t.desc;
  return Response.json(out, { headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" } });
}
