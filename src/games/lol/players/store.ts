import type { Db } from "@/core/db";
import { isPlatform, type Platform } from "../riot/regions";

// Riot IDs that 1DIFF players looked up or saved: they feed the suggestions of the search (Riot has no search by
// name, only by the full "Name#TAG"), tell which server an account plays on, and hold the favorites of an account.
// Only what a player searched on purpose is kept, never the other players of a game.

export const PLAYERS_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS lol_players (
    platform text NOT NULL,
    name_key text NOT NULL,
    tag_key text NOT NULL,
    game_name text NOT NULL,
    tag_line text NOT NULL,
    views integer NOT NULL DEFAULT 1,
    seen_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (platform, name_key, tag_key)
  )`,
  `CREATE INDEX IF NOT EXISTS lol_players_name ON lol_players(name_key text_pattern_ops)`,
  `CREATE TABLE IF NOT EXISTS riot_favorites (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game text NOT NULL,
    platform text NOT NULL,
    name_key text NOT NULL,
    tag_key text NOT NULL,
    game_name text NOT NULL,
    tag_line text NOT NULL,
    added_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, game, platform, name_key, tag_key)
  )`,
];

const ready = new WeakMap<Db, Promise<void>>();
function ensure(db: Db): Promise<void> {
  let p = ready.get(db);
  if (!p) {
    p = (async () => {
      for (const s of PLAYERS_SCHEMA) await db.query(s);
    })();
    p.catch(() => ready.delete(db));
    ready.set(db, p);
  }
  return p;
}

const key = (s: string) => s.trim().toLowerCase();

export type KnownPlayer = { platform: Platform; gameName: string; tagLine: string };
type Row = { platform: string; game_name: string; tag_line: string };
const toPlayer = (r: Row): KnownPlayer | null => (isPlatform(r.platform) ? { platform: r.platform, gameName: r.game_name, tagLine: r.tag_line } : null);
const clean = (rows: Row[]) => rows.map(toPlayer).filter((x): x is KnownPlayer => x !== null);

/** A profile that was found at Riot: counted once more each time it is opened. */
export async function recordPlayer(db: Db, p: KnownPlayer): Promise<void> {
  await ensure(db);
  await db.query(
    `INSERT INTO lol_players (platform, name_key, tag_key, game_name, tag_line) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (platform, name_key, tag_key) DO UPDATE SET views = lol_players.views + 1, seen_at = now(),
       game_name = EXCLUDED.game_name, tag_line = EXCLUDED.tag_line`,
    [p.platform, key(p.gameName), key(p.tagLine), p.gameName.slice(0, 16), p.tagLine.slice(0, 5)],
  );
}

/** Players whose name starts with what was typed (and whose tag starts with the part after "#", if any). Most opened first. */
export async function searchKnown(db: Db, query: string, limit = 8): Promise<KnownPlayer[]> {
  await ensure(db);
  const [name, tag = ""] = query.split("#");
  const esc = (s: string) => key(s).replace(/[\\%_]/g, (c) => `\\${c}`);
  const rows = await db.query<Row>(
    `SELECT platform, game_name, tag_line FROM lol_players WHERE name_key LIKE $1 AND tag_key LIKE $2
     ORDER BY (name_key = $3) DESC, views DESC, seen_at DESC LIMIT $4`,
    [`${esc(name)}%`, `${esc(tag)}%`, key(name), limit],
  );
  return clean(rows);
}

/** The server an account was last seen on, by its Riot ID. */
export async function platformOf(db: Db, gameName: string, tagLine: string): Promise<Platform | null> {
  await ensure(db);
  const [r] = await db.query<Row>(
    `SELECT platform, game_name, tag_line FROM lol_players WHERE name_key = $1 AND tag_key = $2 ORDER BY views DESC LIMIT 1`,
    [key(gameName), key(tagLine)],
  );
  return r ? (toPlayer(r)?.platform ?? null) : null;
}

export type Game = "lol" | "tft";
export type Favorite = KnownPlayer & { game: Game };

export async function favorites(db: Db, userId: string, game?: Game): Promise<Favorite[]> {
  await ensure(db);
  const rows = await db.query<Row & { game: Game }>(
    `SELECT game, platform, game_name, tag_line FROM riot_favorites WHERE user_id = $1 AND ($2::text IS NULL OR game = $2) ORDER BY added_at DESC LIMIT 100`,
    [userId, game ?? null],
  );
  return rows.flatMap((r) => {
    const p = toPlayer(r);
    return p ? [{ ...p, game: r.game }] : [];
  });
}

export async function addFavorite(db: Db, userId: string, f: Favorite): Promise<void> {
  await ensure(db);
  await db.query(
    `INSERT INTO riot_favorites (user_id, game, platform, name_key, tag_key, game_name, tag_line) VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT DO NOTHING`,
    [userId, f.game, f.platform, key(f.gameName), key(f.tagLine), f.gameName.slice(0, 16), f.tagLine.slice(0, 5)],
  );
}

export async function removeFavorite(db: Db, userId: string, f: Favorite): Promise<void> {
  await ensure(db);
  await db.query(`DELETE FROM riot_favorites WHERE user_id = $1 AND game = $2 AND platform = $3 AND name_key = $4 AND tag_key = $5`, [
    userId, f.game, f.platform, key(f.gameName), key(f.tagLine),
  ]);
}
