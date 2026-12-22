import { byPriorityThenScore, listBuildsWide } from "@/games/aoe4/aoe4guides/client";
import { civCodeFromSlug } from "@/games/aoe4/aoe4guides/civs";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { timerSteps } from "@/games/aoe4/aoe4guides/build-timer";
import { getDb, hasDatabase } from "@/core/db";
import { currentUser } from "@/core/account/current";
import { myBuildsFor } from "@/games/aoe4/builds/user-builds";

/** The signed-in player's own builds for the civilization (written in the editor): none when signed out. */
async function ownBuilds(civ: string) {
  const db = hasDatabase() ? await getDb() : null;
  const me = db ? await currentUser() : null;
  if (!db || !me) return [];
  const mine = await myBuildsFor(db, me.user.id, civ);
  return mine.map((b) => ({ id: b.id, title: `★ ${b.title}`, matched: false, steps: timerSteps(b) })).filter((b) => b.steps.length > 0);
}


/**
 * The best builds of a civilization with their timed steps, for the live overlay's "follow a build"
 * choice. `civ` is the aoe4world civilization slug. Source: aoe4guides (cached by the client). The player's
 * own builds come first: what they wrote is what they want to follow.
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
  const best = [...ranked.filter((b) => b.matched), ...ranked.filter((b) => !b.matched)].slice(0, 8);
  const mine = await ownBuilds(civ).catch(() => []);
  // An answer that holds someone's own builds is theirs alone, and must show a build saved a minute ago.
  return Response.json({ builds: [...mine, ...best] }, { headers: { "Cache-Control": mine.length ? "private, no-store" : "private, max-age=600" } });
}
