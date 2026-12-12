import { byPriorityThenScore, listBuildsWide } from "@/games/aoe4/aoe4guides/client";
import { civCodeFromSlug } from "@/games/aoe4/aoe4guides/civs";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { timerSteps } from "@/games/aoe4/aoe4guides/build-timer";

/**
 * The best builds of a civilization with their timed steps, for the live overlay's "follow a build"
 * choice. `civ` is the aoe4world civilization slug. Source: aoe4guides (cached by the client).
 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const civ = civCodeFromSlug(sp.get("civ") ?? "");
  const vs = sp.get("vs");
  // A build is "for the match-up" when its author names the opponent's civilization.
  const names = vs ? [civLabel(vs, "fr"), civLabel(vs, "en")].map((n) => n.toLowerCase()) : [];
  const matches = (b: { title: string; description?: string }) => names.some((n) => `${b.title} ${b.description ?? ""}`.toLowerCase().includes(n));
  if (!civ) return Response.json({ error: "civ" }, { status: 400 });
  const all = await listBuildsWide(civ).catch(() => []);
  const ranked = all
    .sort(byPriorityThenScore)
    .map((b) => ({ id: b.id, title: b.title, matched: matches(b), steps: timerSteps(b) }))
    .filter((b) => b.steps.filter((s) => s.at !== null).length >= 3);
  // Stable sort: the builds that name the opponent come first, each group keeps its priority and score order.
  const builds = [...ranked.filter((b) => b.matched), ...ranked.filter((b) => !b.matched)].slice(0, 8);
  return Response.json({ builds }, { headers: { "Cache-Control": "public, max-age=600" } });
}
