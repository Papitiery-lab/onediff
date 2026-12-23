import { byPriorityThenScore, listBuildsWide } from "@/games/aoe4/aoe4guides/client";
import { civCodeFromSlug } from "@/games/aoe4/aoe4guides/civs";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { timerSteps } from "@/games/aoe4/aoe4guides/build-timer";
import { getDb, hasDatabase } from "@/core/db";
import { currentUser } from "@/core/account/current";
import { myBuildsFor } from "@/games/aoe4/builds/user-builds";
import { myFavorites } from "@/games/aoe4/builds/favorites";
import { anyBuild } from "@/games/aoe4/builds/any-build";
import type { BuildOrder } from "@/games/aoe4/aoe4guides/types";

/** Favourites of one civilization offered in the overlay (the newest ones). */
const MAX_FAVORITES_OFFERED = 8;

/**
 * What the signed-in player chose for the civilization, none when signed out: their own builds (written in the editor,
 * a star), then their favourites (a heart), whatever their origin. A favourite needs three timed steps like any build offered.
 */
async function ownBuilds(civ: string) {
  const db = hasDatabase() ? await getDb() : null;
  const me = db ? await currentUser() : null;
  if (!db || !me) return [];
  const mine = await myBuildsFor(db, me.user.id, civ);
  const stars = mine.map((b) => ({ id: b.id, title: `★ ${b.title}`, matched: false, steps: timerSteps(b) })).filter((b) => b.steps.length > 0);
  const favs = (await myFavorites(db, me.user.id, civ).catch(() => [])).filter((f) => !mine.some((b) => b.id === f.id)).slice(0, MAX_FAVORITES_OFFERED);
  const hearts = (await Promise.all(favs.map((f) => anyBuild(db, f.id))))
    .filter((b): b is BuildOrder => b !== null)
    .map((b) => ({ id: b.id, title: `♥ ${b.title}`, matched: false, steps: timerSteps(b) }))
    .filter((b) => b.steps.filter((s) => s.at !== null).length >= 3);
  return [...stars, ...hearts];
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
  // A favourite is not offered twice.
  const rest = best.filter((b) => !mine.some((m) => m.id === b.id));
  return Response.json({ builds: [...mine, ...rest] }, { headers: { "Cache-Control": mine.length ? "private, no-store" : "private, max-age=600" } });
}
