import type { Db } from "./index";

/**
 * Takes the next slot of a shared rate limit: true when this call may go now, false when another
 * call (from any instance) went less than `seconds` ago or a back-off is running.
 */
export async function takeSlot(db: Db, name: string, seconds: number): Promise<boolean> {
  const rows = await db.query(
    `INSERT INTO api_gate (name, next_at) VALUES ($1, now() + make_interval(secs => $2))
     ON CONFLICT (name) DO UPDATE SET next_at = EXCLUDED.next_at WHERE api_gate.next_at <= now()
     RETURNING name`,
    [name, seconds],
  );
  return rows.length > 0;
}

/** After a refusal (HTTP 429), holds every call of this gate for `seconds`. */
export async function backOff(db: Db, name: string, seconds: number): Promise<void> {
  await db.query(
    `INSERT INTO api_gate (name, next_at) VALUES ($1, now() + make_interval(secs => $2))
     ON CONFLICT (name) DO UPDATE SET next_at = GREATEST(api_gate.next_at, EXCLUDED.next_at)`,
    [name, seconds],
  );
}

/** Keeps the last good answer of an outside API under `name`. */
export async function saveSnapshot(db: Db, name: string, data: unknown): Promise<void> {
  await db.query(
    `INSERT INTO api_snapshot (name, data, saved_at) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (name) DO UPDATE SET data = EXCLUDED.data, saved_at = now()`,
    [name, JSON.stringify(data)],
  );
}

/** The last good answer saved under `name`, or null. */
export async function readSnapshot<T>(db: Db, name: string): Promise<T | null> {
  const rows = (await db.query(`SELECT data FROM api_snapshot WHERE name = $1`, [name])) as { data: T }[];
  return rows[0]?.data ?? null;
}
