import { CIVS, isCivCode } from "@/games/aoe4/aoe4guides/civs";
import { getBuildIcons } from "@/games/aoe4/data/catalog";
import { dataCivFromSlug } from "@/games/aoe4/data/civs";

/** The pictures the build editor offers for a civilization (units, buildings, technologies), named in the page's language. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const code = (sp.get("civ") ?? "").toUpperCase();
  const civ = isCivCode(code) ? dataCivFromSlug(CIVS[code].slug) : undefined;
  if (!civ) return Response.json({ error: "civ" }, { status: 400 });
  const icons = await getBuildIcons(civ, sp.get("lang") === "en" ? "en" : "fr").catch(() => []);
  // The same list for everyone, and it only changes with a game patch.
  return Response.json({ icons }, { headers: { "Cache-Control": icons.length ? "public, max-age=86400" : "no-store" } });
}
