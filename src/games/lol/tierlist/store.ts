import type { Db } from "@/core/db";
import { countMatches, isRole, type PickCount, type TierMatch } from "./stats";

// Tier list counts, in the 1DIFF database (Neon). Only sums are kept, never players.

export const TIERLIST_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS lol_tier_matches (
    match_id text PRIMARY KEY,
    patch text NOT NULL,
    added_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS lol_tier_matches_patch ON lol_tier_matches(patch)`,
  `CREATE TABLE IF NOT EXISTS lol_tier_picks (
    patch text NOT NULL,
    champion_id integer NOT NULL,
    role text NOT NULL,
    games integer NOT NULL,
    wins integer NOT NULL,
    PRIMARY KEY (patch, champion_id, role)
  )`,
  `CREATE TABLE IF NOT EXISTS lol_tier_bans (
    patch text NOT NULL,
    champion_id integer NOT NULL,
    bans integer NOT NULL,
    PRIMARY KEY (patch, champion_id)
  )`,
];

const ready = new WeakMap<Db, Promise<void>>();
export function ensureTierSchema(db: Db): Promise<void> {
  let p = ready.get(db);
  if (!p) {
    p = (async () => {
      for (const s of TIERLIST_SCHEMA) await db.query(s);
    })();
    p.catch(() => ready.delete(db));
    ready.set(db, p);
  }
  return p;
}

/** Match ids already counted, among these. */
export async function knownMatches(db: Db, ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  await ensureTierSchema(db);
  const rows = await db.query<{ match_id: string }>(`SELECT match_id FROM lol_tier_matches WHERE match_id = ANY($1)`, [ids]);
  return new Set(rows.map((r) => r.match_id));
}

/** Adds the games of this patch that were never counted. Returns how many were added. */
export async function addMatches(db: Db, matches: TierMatch[], patch: string): Promise<number> {
  await ensureTierSchema(db);
  const fresh: TierMatch[] = [];
  for (const m of matches) {
    // The insert is the lock: a game seen by two runs at once is counted by only one.
    const rows = await db.query(
      `INSERT INTO lol_tier_matches (match_id, patch) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING match_id`,
      [m.metadata.matchId, patch],
    );
    if (rows.length) fresh.push(m);
  }
  const counts = countMatches(fresh, patch);
  for (const p of counts.picks) {
    await db.query(
      `INSERT INTO lol_tier_picks (patch, champion_id, role, games, wins) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (patch, champion_id, role) DO UPDATE
       SET games = lol_tier_picks.games + EXCLUDED.games, wins = lol_tier_picks.wins + EXCLUDED.wins`,
      [patch, p.championId, p.role, p.games, p.wins],
    );
  }
  for (const [id, n] of counts.bans) {
    await db.query(
      `INSERT INTO lol_tier_bans (patch, champion_id, bans) VALUES ($1, $2, $3)
       ON CONFLICT (patch, champion_id) DO UPDATE SET bans = lol_tier_bans.bans + EXCLUDED.bans`,
      [patch, id, n],
    );
  }
  // Seen games of another patch or queue stay recorded so they are not fetched again,
  // but only countable ones make the total.
  return counts.matches;
}

export type PatchCounts = { patch: string; matches: number; picks: PickCount[]; bans: Map<number, number> };

/** Countable games of a patch: each has exactly 10 picks, so the total is picks / 10. */
export async function loadCounts(db: Db, patch: string): Promise<PatchCounts> {
  await ensureTierSchema(db);
  const [picks, bans] = await Promise.all([
    db.query<{ champion_id: number; role: string; games: number; wins: number }>(
      `SELECT champion_id, role, games, wins FROM lol_tier_picks WHERE patch = $1`,
      [patch],
    ),
    db.query<{ champion_id: number; bans: number }>(`SELECT champion_id, bans FROM lol_tier_bans WHERE patch = $1`, [patch]),
  ]);
  const rows: PickCount[] = picks
    .filter((r) => isRole(r.role))
    .map((r) => ({ championId: Number(r.champion_id), role: r.role as PickCount["role"], games: Number(r.games), wins: Number(r.wins) }));
  const matches = Math.round(rows.reduce((s, r) => s + r.games, 0) / 10);
  return { patch, matches, picks: rows, bans: new Map(bans.map((b) => [Number(b.champion_id), Number(b.bans)])) };
}

/** Patches with counted games, newest first. */
export async function countedPatches(db: Db): Promise<{ patch: string; matches: number }[]> {
  await ensureTierSchema(db);
  const rows = await db.query<{ patch: string; games: number }>(
    `SELECT patch, SUM(games)::int AS games FROM lol_tier_picks GROUP BY patch`,
  );
  return rows
    .map((r) => ({ patch: r.patch, matches: Math.round(Number(r.games) / 10) }))
    .sort((a, b) => b.patch.localeCompare(a.patch, undefined, { numeric: true }));
}
