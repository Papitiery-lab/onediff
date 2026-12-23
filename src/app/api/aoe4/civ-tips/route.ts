import { isCivSlug } from "@/games/aoe4/data/civ-guide";
import { civMatchupTips, generalTips, tipsForCiv, tipView } from "@/games/aoe4/tips";

// What a civilization page does not ship up front (the HTML weighed 2.3 MB, audit 17/12): the rest of the tips it plays
// (part=played), the tips to beat it (part=faced), or one opponent's matchup tips (part=vs&vs=<civ>).
export function GET(req: Request) {
  const url = new URL(req.url);
  const civ = url.searchParams.get("civ") ?? "";
  const lang = url.searchParams.get("lang") === "en" ? "en" : "fr";
  const part = url.searchParams.get("part") ?? "played";
  // The "basics" page (tips that hold for every civ) loads its tail from here too (audit 23/12: 1.4 MB page).
  if (part === "general") return Response.json(generalTips().map((x) => tipView(x, lang)), { headers: { "cache-control": "public, max-age=3600, s-maxage=3600" } });
  if (!isCivSlug(civ)) return new Response("Civilisation inconnue", { status: 404 });
  const headers = { "cache-control": "public, max-age=3600, s-maxage=3600" };
  if (part === "faced") return Response.json(tipsForCiv(civ).faced.map((x) => ({ ...tipView(x, lang), vs: [] })), { headers });
  if (part === "vs") {
    const m = civMatchupTips(civ).find((x) => x.civ === url.searchParams.get("vs"));
    if (!m) return new Response("Adversaire inconnu", { status: 404 });
    return Response.json({ withMe: m.withMe.map((x) => tipView(x, lang, civ)), general: m.general.map((x) => tipView(x, lang)) }, { headers });
  }
  return Response.json(tipsForCiv(civ).played.map((x) => tipView(x, lang, civ)), { headers });
}
