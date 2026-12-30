import { neutralName } from "@/core/account/public-name";
import { currentUser } from "@/core/account/current";
import { DOFUS_GALLERY } from "@/core/site/features";
import items from "@/games/dofus/data/items.json";
import sets from "@/games/dofus/data/sets.json";
import classes from "@/games/dofus/data/classes.json";
import starters from "@/games/dofus/data/starters.json";
import { MAX_PUBLISHED, cleanBuild, cleanSource, cleanText, wearable, type GalleryBuild } from "@/games/dofus/gallery";
import type { ClassInfo, Item, ItemSet } from "@/games/dofus/model";

const noStore = { "Cache-Control": "private, no-store" };
const byId = new Map((items as unknown as Item[]).map((i) => [i.i, i]));
const setsById = new Map((sets as unknown as ItemSet[]).map((s) => [s.i, s]));
const clsBySlug = new Map((classes as unknown as ClassInfo[]).map((c) => [c.s, c]));
const newId = () => `g-${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

/** The name shown publicly: the pseudonym the player chose, else a neutral one. Never `users.name` (it can come from the e-mail address). */
const neutral = neutralName;

type Row = { id: string; user_id: string; author: string; username: string | null; data: Omit<GalleryBuild, "id" | "author" | "official" | "at">; source: GalleryBuild["source"] | null; published_at: string };

/** Public builds: 1DIFF's own first, then the players' (newest first). Members only, like the rest of Dofus. */
export async function GET() {
  const c = await currentUser();
  if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
  const rows = await c.db.query<Row>(`SELECT g.id, g.user_id, g.author, u.username, g.data, g.source, g.published_at FROM dofus_gallery g JOIN users u ON u.id = g.user_id WHERE g.withdrawn_at IS NULL AND g.hidden = false ORDER BY g.published_at DESC LIMIT 300`);
  const official = (starters as unknown as GalleryBuild[]).map((b) => ({ ...b, official: true }));
  const players: GalleryBuild[] = rows.map((r) => ({ ...r.data, id: r.id, author: cleanText(r.username, 40) || neutral(r.user_id), official: false, at: new Date(r.published_at).toISOString(), ...(r.source ? { source: r.source } : {}), mine: r.user_id === c.user.id }));
  return Response.json({ builds: [...official, ...players] }, { headers: noStore });
}

/** Publishes a copy of one of the player's builds. Refused when the build cannot be worn in game, as far as our data knows. */
export async function POST(req: Request) {
  const c = await currentUser();
  if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
  if (!DOFUS_GALLERY) return Response.json({ error: "closed" }, { status: 403, headers: noStore });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const b = cleanBuild(body?.build);
  if (!b) return Response.json({ error: "build" }, { status: 400, headers: noStore });
  const why = wearable(b, byId, setsById, clsBySlug.get(b.cls));
  if (why) return Response.json({ error: "not-wearable", why }, { status: 422, headers: noStore });
  const [n] = await c.db.query<{ n: string }>(`SELECT count(*)::text AS n FROM dofus_gallery WHERE user_id = $1 AND withdrawn_at IS NULL`, [c.user.id]);
  if (Number(n?.n ?? 0) >= MAX_PUBLISHED) return Response.json({ error: "limit" }, { status: 409, headers: noStore });
  const id = newId();
  await c.db.query(`INSERT INTO dofus_gallery (id, user_id, author, data, source) VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)`, [id, c.user.id, cleanText(c.user.username, 40) || neutral(c.user.id), JSON.stringify(b), JSON.stringify(cleanSource(body?.source) ?? null)]);
  return Response.json({ id }, { headers: noStore });
}

/** Withdraws one of the player's own public builds. */
export async function DELETE(req: Request) {
  const c = await currentUser();
  if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  await c.db.query(`UPDATE dofus_gallery SET withdrawn_at = now() WHERE id = $1 AND user_id = $2`, [id, c.user.id]);
  return Response.json({ ok: true }, { headers: noStore });
}
