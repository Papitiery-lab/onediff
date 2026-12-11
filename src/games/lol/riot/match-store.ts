import type { Db } from "@/core/db";
import type { RawMatch } from "./match";

// A finished game never changes: once fetched from Riot it is kept in the database for good,
// so each game costs ONE Riot request for the whole life of the site (the personal key allows 100 per 2 minutes).

const SCHEMA = `CREATE TABLE IF NOT EXISTS lol_matches (
  match_id text PRIMARY KEY,
  data jsonb NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now()
)`;

const ready = new WeakMap<Db, Promise<void>>();
function ensure(db: Db): Promise<void> {
  let p = ready.get(db);
  if (!p) {
    p = db.query(SCHEMA).then(() => undefined);
    p.catch(() => ready.delete(db));
    ready.set(db, p);
  }
  return p;
}

export async function loadStoredMatch(db: Db, matchId: string): Promise<RawMatch | null> {
  await ensure(db);
  const rows = await db.query<{ data: RawMatch | string }>(`SELECT data FROM lol_matches WHERE match_id = $1`, [matchId]);
  const d = rows[0]?.data;
  return d ? (typeof d === "string" ? (JSON.parse(d) as RawMatch) : d) : null;
}

export async function saveMatch(db: Db, matchId: string, m: RawMatch): Promise<void> {
  await ensure(db);
  await db.query(`INSERT INTO lol_matches (match_id, data) VALUES ($1, $2::jsonb) ON CONFLICT (match_id) DO NOTHING`, [matchId, JSON.stringify(m)]);
}
