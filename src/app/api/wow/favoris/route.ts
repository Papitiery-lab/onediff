import { currentUser } from "@/core/account/current";
import { saveWowFavorites, wowFavorites } from "@/core/account/store";

const headers = { "Cache-Control": "private, no-store" };

/** The signed-in player's favourite WoW characters and guilds. `signedIn: false` when signed out. */
export async function GET() {
  const c = await currentUser();
  if (!c) return Response.json({ signedIn: false, favorites: [] }, { headers });
  return Response.json({ signedIn: true, favorites: await wowFavorites(c.db, c.user.id) }, { headers });
}

/** Replaces the favourites with the list sent (the browser merges its own with the stored one first). */
export async function PUT(req: Request) {
  const c = await currentUser();
  if (!c) return Response.json({ signedIn: false }, { status: 401, headers });
  // Same-origin only: the session cookie is SameSite=Lax, and a cross-site form cannot send JSON, but check anyway.
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return Response.json({ error: "origin" }, { status: 403, headers });
  const body = (await req.json().catch(() => null)) as { favorites?: unknown } | null;
  return Response.json({ signedIn: true, favorites: await saveWowFavorites(c.db, c.user.id, body?.favorites) }, { headers });
}
