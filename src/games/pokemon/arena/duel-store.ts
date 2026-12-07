import { randomBytes } from "node:crypto";
import type { Db } from "@/core/db";
import type { Mode } from "../components/my-data";
import type { DuelChoice, DuelData, DuelSide } from "./duel";
import type { ArenaSet } from "./types";

/** A battle between two players, as saved (see the pkm_duels table). */
export type DuelRow = {
  id: string;
  mode: Mode;
  seed: string;
  hostId: string;
  hostName: string;
  hostTeam: ArenaSet[];
  hostTitle: string;
  guestId: string | null;
  guestName: string | null;
  guestTeam: ArenaSet[] | null;
  guestTitle: string;
  choices: DuelChoice[];
  version: number;
  status: "waiting" | "active" | "ended";
  winner: DuelSide | null;
  updatedAt: string;
};

type Raw = Record<string, unknown>;
const json = <T,>(x: unknown): T => (typeof x === "string" ? JSON.parse(x) : x) as T;
const row = (r: Raw): DuelRow => ({
  id: r.id as string,
  mode: r.mode as Mode,
  seed: r.seed as string,
  hostId: r.host_id as string,
  hostName: r.host_name as string,
  hostTeam: json<ArenaSet[]>(r.host_team),
  hostTitle: (r.host_title as string) ?? "",
  guestId: (r.guest_id as string) ?? null,
  guestName: (r.guest_name as string) ?? null,
  guestTeam: r.guest_team ? json<ArenaSet[]>(r.guest_team) : null,
  guestTitle: (r.guest_title as string) ?? "",
  choices: json<DuelChoice[]>(r.choices),
  version: Number(r.version),
  status: r.status as DuelRow["status"],
  winner: (r.winner as DuelSide) ?? null,
  updatedAt: new Date(r.updated_at as string).toISOString(),
});

/** 10 letters and digits: short enough to share, too many to guess. */
const ALPHABET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newDuelId(): string {
  return [...randomBytes(10)].map((b) => ALPHABET[b % ALPHABET.length]).join("");
}

export const duelData = (d: DuelRow): DuelData => ({
  mode: d.mode,
  seed: d.seed,
  p1: { name: d.hostName, sets: d.hostTeam },
  // Two players with the same name would make the winner unclear: the guest's gets a mark.
  p2: d.guestTeam && d.guestName ? { name: d.guestName === d.hostName ? `${d.guestName} (2)` : d.guestName, sets: d.guestTeam } : null,
  choices: d.choices,
});

/** The side of a user in a battle, or null when they are not in it. */
export const sideOf = (d: DuelRow, userId: string): DuelSide | null => (d.hostId === userId ? "p1" : d.guestId === userId ? "p2" : null);

export async function createDuel(db: Db, o: { id: string; userId: string; name: string; mode: Mode; seed: string; team: ArenaSet[]; title: string }): Promise<void> {
  // Battles left for a week are cleared now and then, when a new one starts.
  await db.query(`DELETE FROM pkm_duels WHERE updated_at < now() - interval '7 days'`);
  await db.query(
    `INSERT INTO pkm_duels (id, mode, seed, host_id, host_name, host_team, host_title) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
    [o.id, o.mode, o.seed, o.userId, o.name.slice(0, 40), JSON.stringify(o.team), o.title.slice(0, 80)],
  );
}

export async function getDuel(db: Db, id: string): Promise<DuelRow | null> {
  if (!/^[A-Za-z0-9]{6,16}$/.test(id)) return null;
  const [r] = await db.query<Raw>(`SELECT * FROM pkm_duels WHERE id = $1`, [id]);
  return r ? row(r) : null;
}

/** The friend who opened the link takes the free place. False when it was taken meanwhile. */
export async function joinDuel(db: Db, id: string, o: { userId: string; name: string; team: ArenaSet[]; title: string }): Promise<boolean> {
  const rows = await db.query<Raw>(
    `UPDATE pkm_duels SET guest_id = $2, guest_name = $3, guest_team = $4::jsonb, guest_title = $5, status = 'active', version = version + 1, updated_at = now()
     WHERE id = $1 AND guest_id IS NULL AND host_id <> $2 RETURNING id`,
    [id, o.userId, o.name.slice(0, 40), JSON.stringify(o.team), o.title.slice(0, 80)],
  );
  return rows.length === 1;
}

/**
 * Adds a choice, only if nobody played since `version` was read (both players may answer at the same time: the
 * second one reads again and replays). False when the version moved.
 */
export async function addChoice(db: Db, id: string, version: number, choice: DuelChoice, end: { ended: boolean; winner: DuelSide | "" }): Promise<boolean> {
  const rows = await db.query<Raw>(
    `UPDATE pkm_duels SET choices = choices || $3::jsonb, version = version + 1, updated_at = now(),
       status = CASE WHEN $4 THEN 'ended' ELSE status END, winner = CASE WHEN $4 THEN NULLIF($5, '') ELSE winner END
     WHERE id = $1 AND version = $2 AND status = 'active' RETURNING id`,
    [id, version, JSON.stringify([choice]), end.ended, end.winner],
  );
  return rows.length === 1;
}

/** The host takes back a challenge nobody accepted. */
export async function cancelDuel(db: Db, id: string, userId: string): Promise<boolean> {
  const rows = await db.query<Raw>(`DELETE FROM pkm_duels WHERE id = $1 AND host_id = $2 AND status = 'waiting' RETURNING id`, [id, userId]);
  return rows.length === 1;
}

/** The user's battles of the last days, the ones still going first. */
export async function myDuels(db: Db, userId: string): Promise<DuelRow[]> {
  const rows = await db.query<Raw>(
    `SELECT * FROM pkm_duels WHERE (host_id = $1 OR guest_id = $1) AND updated_at > now() - interval '3 days'
     ORDER BY (status = 'ended'), updated_at DESC LIMIT 10`,
    [userId],
  );
  return rows.map(row);
}
