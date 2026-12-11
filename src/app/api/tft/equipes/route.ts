import { currentUser } from "@/core/account/current";

type Row = { id: string; name: string; units: unknown; saved_at: string };
type TeamIn = { id: string; name: string; units: unknown[]; at: string };

const noStore = { "Cache-Control": "private, no-store" };

/** The TFT teams of the signed-in player. 401 when signed out (the browser then keeps them locally). */
export async function GET() {
  const c = await currentUser();
  if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
  const rows = await c.db.query<Row>("SELECT id, name, units, saved_at FROM tft_teams WHERE user_id = $1 ORDER BY saved_at DESC LIMIT 60", [c.user.id]);
  return Response.json({ teams: rows.map((r) => ({ id: r.id, name: r.name, units: r.units, at: new Date(r.saved_at).toISOString() })) }, { headers: noStore });
}

/** Replaces the player's teams with the given list (at most 60). */
export async function PUT(req: Request) {
  const c = await currentUser();
  if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
  const body = (await req.json().catch(() => null)) as { teams?: TeamIn[] } | null;
  const teams = (body?.teams ?? [])
    .filter((t) => t && typeof t.id === "string" && /^[a-z0-9]{4,16}$/i.test(t.id) && Array.isArray(t.units) && t.units.length <= 60)
    .slice(0, 60);
  const ids = teams.map((t) => t.id);
  await c.db.query("DELETE FROM tft_teams WHERE user_id = $1 AND NOT (id = ANY($2::text[]))", [c.user.id, ids]);
  for (const t of teams) {
    const at = Number.isNaN(Date.parse(t.at)) ? new Date().toISOString() : t.at;
    await c.db.query(
      `INSERT INTO tft_teams (user_id, id, name, units, saved_at) VALUES ($1, $2, $3, $4::jsonb, $5)
       ON CONFLICT (user_id, id) DO UPDATE SET name = EXCLUDED.name, units = EXCLUDED.units, saved_at = EXCLUDED.saved_at`,
      [c.user.id, t.id, String(t.name ?? "").slice(0, 40) || "Équipe", JSON.stringify(t.units), at],
    );
  }
  return Response.json({ ok: true, count: teams.length }, { headers: noStore });
}
