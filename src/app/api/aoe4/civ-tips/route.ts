import { isCivSlug } from "@/games/aoe4/data/civ-guide";
import { tipsForCiv, tipView } from "@/games/aoe4/tips";

// All the tips a civilization page plays, for the "Voir les N autres" button: the page itself only ships a balanced
// first batch, because sending all of them made the HTML weigh 2.3 MB (audit 17/12).
export function GET(req: Request) {
  const url = new URL(req.url);
  const civ = url.searchParams.get("civ") ?? "";
  const lang = url.searchParams.get("lang") === "en" ? "en" : "fr";
  if (!isCivSlug(civ)) return new Response("Civilisation inconnue", { status: 404 });
  return Response.json(tipsForCiv(civ).played.map((x) => tipView(x, lang, civ)), {
    headers: { "cache-control": "public, max-age=3600, s-maxage=3600" },
  });
}
