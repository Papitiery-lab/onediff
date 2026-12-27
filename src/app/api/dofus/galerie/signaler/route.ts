import { currentUser } from "@/core/account/current";
import { HIDE_AFTER_REPORTS } from "@/games/dofus/gallery";

const noStore = { "Cache-Control": "private, no-store" };

/** A player reports a public build (a misplaced name for instance). Enough reports from different players hide it until a person looks. */
export async function POST(req: Request) {
  const c = await currentUser();
  if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
  const id = String(((await req.json().catch(() => null)) as { id?: unknown } | null)?.id ?? "");
  if (!/^g-[a-f0-9]{16}$/.test(id)) return Response.json({ error: "id" }, { status: 400, headers: noStore });
  await c.db.query(`INSERT INTO dofus_gallery_reports (build_id, user_id) SELECT id, $2 FROM dofus_gallery WHERE id = $1 AND user_id <> $2 ON CONFLICT DO NOTHING`, [id, c.user.id]);
  await c.db.query(`UPDATE dofus_gallery SET hidden = true WHERE id = $1 AND (SELECT count(*) FROM dofus_gallery_reports WHERE build_id = $1) >= ${HIDE_AFTER_REPORTS}`, [id]);
  return Response.json({ ok: true }, { headers: noStore });
}
