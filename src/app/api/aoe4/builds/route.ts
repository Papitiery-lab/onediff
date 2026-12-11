import { byPriorityThenScore, listBuildsWide } from "@/games/aoe4/aoe4guides/client";
import { civCodeFromSlug } from "@/games/aoe4/aoe4guides/civs";
import { timerSteps } from "@/games/aoe4/aoe4guides/build-timer";

/**
 * The best builds of a civilization with their timed steps, for the live overlay's "follow a build"
 * choice. `civ` is the aoe4world civilization slug. Source: aoe4guides (cached by the client).
 */
export async function GET(req: Request) {
  const civ = civCodeFromSlug(new URL(req.url).searchParams.get("civ") ?? "");
  if (!civ) return Response.json({ error: "civ" }, { status: 400 });
  const all = await listBuildsWide(civ).catch(() => []);
  const builds = all
    .sort(byPriorityThenScore)
    .map((b) => ({ id: b.id, title: b.title, steps: timerSteps(b) }))
    .filter((b) => b.steps.filter((s) => s.at !== null).length >= 3)
    .slice(0, 8);
  return Response.json({ builds }, { headers: { "Cache-Control": "public, max-age=600" } });
}
