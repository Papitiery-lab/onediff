import { civsFrom, modeOf, planView, rankOf } from "@/games/aoe4/tools/plan-view";
import { teamSize } from "@/games/aoe4/tools/teams";

/**
 * Game plan of a team, texts in the asked language: used by the live game page and the player
 * profile once a game has started. Same params as the composition tool (mode, n1..n4, e1..e4) + lang.
 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const mode = modeOf(sp.get("mode"));
  const size = teamSize(mode);
  const ours = civsFrom((k) => sp.get(k), "n", size);
  const theirs = civsFrom((k) => sp.get(k), "e", size);
  if (ours.length !== size) return Response.json({ error: "team" }, { status: 400 });
  const view = await planView(mode, ours, theirs, sp.get("lang") === "en" ? "en" : "fr", sp.get("carte"), rankOf(sp.get("rang")), Math.min(Math.max(Number(sp.get("me")) || 0, 0), size - 1));
  return Response.json(view, { headers: { "Cache-Control": "public, max-age=300" } });
}
