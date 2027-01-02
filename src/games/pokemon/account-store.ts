import { currentUser } from "@/core/account/current";

/**
 * The player's teams and battle log, kept on their 1DIFF account so they follow them from the phone to the PC.
 * Same shape as the TFT teams: the browser sends its whole list, the server keeps it (a signed-out visitor gets 401
 * and keeps everything in the browser as before). Each entry is stored whole as JSON.
 */
type Table = "pkm_teams" | "pkm_battles" | "dofus_builds" | "dofus_fights";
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

/** When an entry was last changed: `edited` once it was corrected, else its own date. Never in the future, so that a wrong clock cannot lock it. */
export function savedAt(e: Entry, now = Date.now()): string {
  const last = Math.max(...[e.at, e.edited].map((d) => (typeof d === "string" ? Date.parse(d) : NaN)).filter((n) => !Number.isNaN(n)));
  return new Date(Number.isFinite(last) ? Math.min(last, now) : now).toISOString();
}

type Gone = { id: string; at: string };

/** The deletions of a request body: a valid id and a date, at most `max`. */
export function cleanGone(list: unknown, max: number): Gone[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((g): g is Gone => !!g && typeof g === "object" && typeof (g as Gone).id === "string" && ID.test((g as Gone).id) && typeof (g as Gone).at === "string" && !Number.isNaN(Date.parse((g as Gone).at)))
    .slice(0, max);
}

/** How long a deletion is remembered: a device not seen for longer than this may bring the entry back. */
const KEEP_DAYS = 90;

export function handlers(table: Table, key: "teams" | "battles" | "builds" | "fights", max: number, check: (e: Entry) => boolean) {
  return {
    async GET() {
      const c = await currentUser();
      if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
      const rows = await c.db.query<{ data: Entry }>(`SELECT data FROM ${table} WHERE user_id = $1 AND deleted_at IS NULL ORDER BY saved_at DESC LIMIT ${max}`, [c.user.id]);
      const gone = await c.db.query<{ id: string; deleted_at: string }>(`SELECT id, deleted_at FROM ${table} WHERE user_id = $1 AND deleted_at IS NOT NULL AND deleted_at > now() - interval '${KEEP_DAYS} days'`, [c.user.id]);
      return Response.json({ [key]: rows.map((r) => r.data), deleted: gone.map((g) => ({ id: g.id, at: new Date(g.deleted_at).toISOString() })) }, { headers: noStore });
    },
    /**
     * Adds the given entries and deletions to the player's list. An entry only replaces an older one and never brings
     * back something deleted after it was last changed; a deletion only removes what was not changed after it.
     */
    async PUT(req: Request) {
      const c = await currentUser();
      if (!c) return Response.json({ error: "connexion" }, { status: 401, headers: noStore });
      const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
      const list = cleanEntries(body?.[key], max, check);
      const gone = cleanGone(body?.deleted, max * 2);
      for (const e of list) {
        await c.db.query(
          `INSERT INTO ${table} (user_id, id, data, saved_at) VALUES ($1, $2, $3::jsonb, $4)
           ON CONFLICT (user_id, id) DO UPDATE SET data = EXCLUDED.data, saved_at = EXCLUDED.saved_at, deleted_at = NULL
           WHERE ${table}.saved_at < EXCLUDED.saved_at AND (${table}.deleted_at IS NULL OR ${table}.deleted_at < EXCLUDED.saved_at)`,
          [c.user.id, e.id, JSON.stringify(e), savedAt(e)],
        );
      }
      for (const g of gone) {
        await c.db.query(
          `INSERT INTO ${table} (user_id, id, data, saved_at, deleted_at) VALUES ($1, $2, '{}'::jsonb, $3, $3)
           ON CONFLICT (user_id, id) DO UPDATE SET deleted_at = EXCLUDED.deleted_at
           WHERE ${table}.saved_at <= EXCLUDED.deleted_at AND (${table}.deleted_at IS NULL OR ${table}.deleted_at < EXCLUDED.deleted_at)`,
          [c.user.id, g.id, g.at],
        );
      }
      await c.db.query(`DELETE FROM ${table} WHERE user_id = $1 AND deleted_at < now() - interval '${KEEP_DAYS} days'`, [c.user.id]);
      return Response.json({ ok: true, count: list.length }, { headers: noStore });
    },
  };
}
