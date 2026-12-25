import { currentUser } from "@/core/account/current";

/**
 * The player's teams and battle log, kept on their 1DIFF account so they follow them from the phone to the PC.
 * Same shape as the TFT teams: the browser sends its whole list, the server keeps it (a signed-out visitor gets 401
 * and keeps everything in the browser as before). Each entry is stored whole as JSON.
 */
type Table = "pkm_teams" | "pkm_battles";
type Entry = { id: string; at: string; [key: string]: unknown };

const noStore = { "Cache-Control": "private, no-store" };
const ID = /^[A-Za-z0-9-]{4,64}$/;
/** An entry bigger than this is refused (a battle with its log stays far below). */
const MAX_BYTES = 60_000;

/** The entries of a request body that are safe to store: a valid id, a date, a size within limits. */
export function cleanEntries(list: unknown, max: number, check: (e: Entry) => boolean): Entry[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((e): e is Entry => !!e && typeof e === "object" && typeof (e as Entry).id === "string" && ID.test((e as Entry).id) && check(e as Entry))
    .filter((e) => JSON.stringify(e).length <= MAX_BYTES)
    .slice(0, max);
}

export function handlers(table: Table, key: "teams" | "battles", max: number, check: (e: Entry) => boolean) {
  return {
    async GET() {
      const c = await currentUser();
      if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
      const rows = await c.db.query<{ data: Entry }>(`SELECT data FROM ${table} WHERE user_id = $1 ORDER BY saved_at DESC LIMIT ${max}`, [c.user.id]);
      return Response.json({ [key]: rows.map((r) => r.data) }, { headers: noStore });
    },
    /** Replaces the player's list with the given one. */
    async PUT(req: Request) {
      const c = await currentUser();
      if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
      const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
      const list = cleanEntries(body?.[key], max, check);
      await c.db.query(`DELETE FROM ${table} WHERE user_id = $1 AND NOT (id = ANY($2::text[]))`, [c.user.id, list.map((e) => e.id)]);
      for (const e of list) {
        const at = Number.isNaN(Date.parse(e.at)) ? new Date().toISOString() : e.at;
        await c.db.query(
          `INSERT INTO ${table} (user_id, id, data, saved_at) VALUES ($1, $2, $3::jsonb, $4)
           ON CONFLICT (user_id, id) DO UPDATE SET data = EXCLUDED.data, saved_at = EXCLUDED.saved_at`,
          [c.user.id, e.id, JSON.stringify(e), at],
        );
      }
      return Response.json({ ok: true, count: list.length }, { headers: noStore });
    },
  };
}
