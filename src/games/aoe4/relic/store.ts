import type { Db } from "@/core/db";
import type { CustomGame } from "./custom-games";

/**
 * The game's service only lists about the last 10 custom games of a player: each one read is kept here, so the list
 * grows with the visits instead of sliding (table aoe4_custom_games).
 */

export async function saveCustomGames(db: Db, games: CustomGame[]): Promise<void> {
  for (const g of games) {
    await db.query(
      `INSERT INTO aoe4_custom_games (id, started_at, duration, map, map_name, profile_ids, players)
       VALUES ($1, to_timestamp($2), $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
      [g.id, g.startedAt, g.duration, g.map, g.mapName, g.players.map((p) => p.profileId), JSON.stringify(g.players)],
    );
  }
}

type Row = { id: string | number; started: string | number; duration: number; map: string | null; map_name: string; players: CustomGame["players"] | string };

export async function listCustomGames(db: Db, profileId: number, limit = 50): Promise<CustomGame[]> {
  const rows = await db.query<Row>(
    `SELECT id, extract(epoch FROM started_at) AS started, duration, map, map_name, players FROM aoe4_custom_games
     WHERE profile_ids @> ARRAY[$1]::bigint[] ORDER BY started_at DESC LIMIT $2`,
    [profileId, limit],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    startedAt: Math.round(Number(r.started)),
    duration: r.duration,
    map: r.map,
    mapName: r.map_name,
    players: typeof r.players === "string" ? JSON.parse(r.players) : r.players,
  }));
}
