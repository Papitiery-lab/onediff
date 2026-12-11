import type { Db } from "@/core/db";
import { countBuilds, type BuildKind, type BuildRow } from "./builds";
import { countMatches, isRank, isRole, ranksFrom, type PickCount, type Rank, type TierMatch } from "./stats";

// Tier list counts, in the 1DIFF database (Neon). Only sums are kept, never players.

export const TIERLIST_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS lol_tier_matches (
    match_id text PRIMARY KEY,
    patch text NOT NULL,
    added_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS lol_tier_matches_patch ON lol_tier_matches(patch)`,
  `CREATE TABLE IF NOT EXISTS lol_tier_picks2 (
    patch text NOT NULL,
    tier text NOT NULL,
    champion_id integer NOT NULL,
    role text NOT NULL,
    games integer NOT NULL,
    wins integer NOT NULL,
    PRIMARY KEY (patch, tier, champion_id, role)
  )`,
  `CREATE TABLE IF NOT EXISTS lol_champ_builds (
    patch text NOT NULL,
    tier text NOT NULL,
    champion_id integer NOT NULL,
    role text NOT NULL,
    kind text NOT NULL,
    key text NOT NULL,
    games integer NOT NULL,
    wins integer NOT NULL,
    PRIMARY KEY (patch, tier, champion_id, role, kind, key)
  )`,
  `CREATE TABLE IF NOT EXISTS lol_tier_bans2 (
    patch text NOT NULL,
    tier text NOT NULL,
    champion_id integer NOT NULL,
    bans integer NOT NULL,
    PRIMARY KEY (patch, tier, champion_id)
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
  let added = 0;
  const tiers = new Set(fresh.map((m) => (isRank(m.tier) ? m.tier : "EMERALD")));
  for (const tier of tiers) {
    const counts = countMatches(fresh.filter((m) => (isRank(m.tier) ? m.tier : "EMERALD") === tier), patch);
    added += counts.matches;
    for (const p of counts.picks) {
      await db.query(
        `INSERT INTO lol_tier_picks2 (patch, tier, champion_id, role, games, wins) VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (patch, tier, champion_id, role) DO UPDATE
         SET games = lol_tier_picks2.games + EXCLUDED.games, wins = lol_tier_picks2.wins + EXCLUDED.wins`,
        [patch, tier, p.championId, p.role, p.games, p.wins],
      );
    }
    for (const [id, n] of counts.bans) {
      await db.query(
        `INSERT INTO lol_tier_bans2 (patch, tier, champion_id, bans) VALUES ($1, $2, $3, $4)
         ON CONFLICT (patch, tier, champion_id) DO UPDATE SET bans = lol_tier_bans2.bans + EXCLUDED.bans`,
        [patch, tier, id, n],
      );
    }
  }
  const builds = countBuilds(fresh, patch);
  for (let i = 0; i < builds.length; i += 200) await upsertBuilds(db, patch, builds.slice(i, i + 200));
  // Seen games of another patch or queue stay recorded so they are not fetched again,
  // but only countable ones make the total.
  return added;
}

export type PatchCounts = { patch: string; matches: number; picks: PickCount[]; bans: Map<number, number> };

/** Countable games of a patch from this rank up ("Gold+"): each has exactly 10 picks, so the total is picks / 10. */
export async function loadCounts(db: Db, patch: string, min: Rank = "IRON"): Promise<PatchCounts> {
  await ensureTierSchema(db);
  const tiers = ranksFrom(min);
  const [picks, bans] = await Promise.all([
    db.query<{ champion_id: number; role: string; games: number; wins: number }>(
      `SELECT champion_id, role, SUM(games)::int AS games, SUM(wins)::int AS wins FROM lol_tier_picks2 WHERE patch = $1 AND tier = ANY($2) GROUP BY champion_id, role`,
      [patch, tiers],
    ),
    db.query<{ champion_id: number; bans: number }>(
      `SELECT champion_id, SUM(bans)::int AS bans FROM lol_tier_bans2 WHERE patch = $1 AND tier = ANY($2) GROUP BY champion_id`,
      [patch, tiers],
    ),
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
    `SELECT patch, SUM(games)::int AS games FROM lol_tier_picks2 GROUP BY patch`,
  );
  return rows
    .map((r) => ({ patch: r.patch, matches: Math.round(Number(r.games) / 10) }))
    .sort((a, b) => b.patch.localeCompare(a.patch, undefined, { numeric: true }));
}

async function upsertBuilds(db: Db, patch: string, rows: BuildRow[]): Promise<void> {
  if (rows.length === 0) return;
  const params: unknown[] = [patch];
  const values = rows.map((r) => {
    const n = params.length;
    params.push(r.tier, r.championId, r.role, r.kind, r.key, r.games, r.wins);
    return `($1, $${n + 1}, $${n + 2}, $${n + 3}, $${n + 4}, $${n + 5}, $${n + 6}, $${n + 7})`;
  });
  await db.query(
    `INSERT INTO lol_champ_builds (patch, tier, champion_id, role, kind, key, games, wins) VALUES ${values.join(", ")}
     ON CONFLICT (patch, tier, champion_id, role, kind, key) DO UPDATE
     SET games = lol_champ_builds.games + EXCLUDED.games, wins = lol_champ_builds.wins + EXCLUDED.wins`,
    params,
  );
}

export type BuildChoice = { key: string; games: number; wins: number };
export type ChampionBuilds = Record<BuildKind, BuildChoice[]> & { games: number };

/** Choices of a champion in a role on a patch, from this rank up, most played first (top `limit` of each kind). */
export async function loadBuilds(db: Db, patch: string, championId: number, role: string, min: Rank = "IRON", limit = 12): Promise<ChampionBuilds> {
  await ensureTierSchema(db);
  const rows = await db.query<{ kind: BuildKind; key: string; games: number; wins: number }>(
    `SELECT kind, key, SUM(games)::int AS games, SUM(wins)::int AS wins FROM lol_champ_builds
     WHERE patch = $1 AND champion_id = $2 AND role = $3 AND tier = ANY($4) GROUP BY kind, key`,
    [patch, championId, role, ranksFrom(min)],
  );
  const out: ChampionBuilds = { keystone: [], secondary: [], item: [], spells: [], vs: [], games: 0 };
  for (const r of rows) out[r.kind]?.push({ key: r.key, games: Number(r.games), wins: Number(r.wins) });
  for (const k of ["keystone", "secondary", "item", "spells", "vs"] as BuildKind[]) {
    out[k].sort((a, b) => b.games - a.games);
    out[k] = out[k].slice(0, limit);
  }
  out.games = out.keystone.reduce((s, c) => s + c.games, 0);
  return out;
}
