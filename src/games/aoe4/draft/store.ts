import { randomBytes } from "node:crypto";
import type { Db } from "@/core/db";
import { apply, createDraft, DraftError, join, seriesWinner, tick, viewFor, type Action, type DraftState, type DraftView, type Format, type Side } from "./engine";

/** One draft room: two 1DIFF accounts, the state as JSON, and a version so two moves at once never overwrite each other. */
export type Room = {
  id: string; hostId: string; guestId: string | null; hostName: string; guestName: string | null; state: DraftState; version: number;
  /** Tournament name given by the host, null for a friendly series. */
  tournament: string | null;
  /** aoe4world profile each player chose to play with (one of their own verified profiles), or null. */
  profiles: [number | null, number | null];
};
/** now: the server's clock, so the page counts down from the right time even when the visitor's clock is off. */
export type RoomView = { id: string; names: [string, string | null]; tournament: string | null; me: Side | null; canJoin: boolean; version: number; now: number; draft: DraftView };

type Row = {
  id: string; host_id: string; guest_id: string | null; host_name: string; guest_name: string | null; state: DraftState | string; version: number;
  tournament: string | null; host_profile: string | number | null; guest_profile: string | number | null;
};
const num = (v: string | number | null) => (v === null ? null : Number(v));
const toRoom = (r: Row): Room => ({
  id: r.id, hostId: r.host_id, guestId: r.guest_id, hostName: r.host_name, guestName: r.guest_name,
  state: typeof r.state === "string" ? (JSON.parse(r.state) as DraftState) : r.state, version: Number(r.version),
  tournament: r.tournament, profiles: [num(r.host_profile), num(r.guest_profile)],
});

/** Room codes: 10 letters and digits, no look-alikes (0/O, 1/l/I). */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const isRoomId = (id: string) => /^[a-z2-9]{10}$/.test(id);
const newId = () => [...randomBytes(10)].map((b) => ALPHABET[b % ALPHABET.length]).join("");

export const cleanTournament = (name: string | null | undefined) => name?.replace(/\s+/g, " ").trim().slice(0, 60) || null;

export async function createRoom(
  db: Db,
  hostId: string,
  opts: { format: Format; timer: number; mapPool: string[]; civPool: string[]; tournament?: string | null; profile?: number | null },
): Promise<string> {
  const state = createDraft(opts);
  // Unfinished rooms are kept 30 days after their last move (cleaned here, at no extra cost the rest of the time). Finished
  // series stay: they are the tournament results of the profiles.
  await db.query(`DELETE FROM draft_rooms WHERE finished_at IS NULL AND updated_at < now() - interval '30 days'`);
  const id = newId();
  await db.query(`INSERT INTO draft_rooms (id, host_id, state, tournament, host_profile) VALUES ($1, $2, $3, $4, $5)`, [
    id, hostId, JSON.stringify(state), cleanTournament(opts.tournament), opts.profile ?? null,
  ]);
  return id;
}

export async function loadRoom(db: Db, id: string): Promise<Room | null> {
  if (!isRoomId(id)) return null;
  const rows = await db.query<Row>(
    `SELECT r.id, r.host_id, r.guest_id, h.name AS host_name, g.name AS guest_name, r.state, r.version, r.tournament, r.host_profile, r.guest_profile
     FROM draft_rooms r JOIN users h ON h.id = r.host_id LEFT JOIN users g ON g.id = r.guest_id WHERE r.id = $1`,
    [id],
  );
  return rows[0] ? toRoom(rows[0]) : null;
}

/** Saves only if nobody moved in between; false means someone did (the caller reloads and tries again). */
async function save(db: Db, room: Room, state: DraftState, guestId = room.guestId, guestProfile = room.profiles[1]): Promise<boolean> {
  // A series is finished once one side has the wins it needs (every game counted was confirmed by both players).
  const finished = seriesWinner(state) !== null;
  const rows = await db.query<{ version: number }>(
    `UPDATE draft_rooms SET state = $3, guest_id = $4, guest_profile = $5, version = version + 1, updated_at = now(),
       finished_at = CASE WHEN $6::boolean THEN coalesce(finished_at, now()) ELSE NULL END
     WHERE id = $1 AND version = $2 RETURNING version`,
    [room.id, room.version, JSON.stringify(state), guestId, guestProfile, finished],
  );
  return rows.length === 1;
}

export const sideOf = (room: Room, userId: string | null): Side | null => (userId && userId === room.hostId ? 0 : userId && userId === room.guestId ? 1 : null);

export function roomView(room: Room, userId: string | null): RoomView {
  const me = sideOf(room, userId);
  return {
    id: room.id, names: [room.hostName, room.guestName], tournament: room.tournament, me, version: room.version, now: Date.now(),
    canJoin: !!userId && room.guestId === null && me === null,
    draft: viewFor(room.state, me),
  };
}

/**
 * Reads a room for one viewer, first playing what timed out (a random choice, like aoe2cm). Several viewers may do this at
 * once: only the first save wins, the others read again.
 */
export async function readRoom(db: Db, id: string, userId: string | null, now = Date.now()): Promise<RoomView | null> {
  for (let i = 0; i < 3; i++) {
    const room = await loadRoom(db, id);
    if (!room) return null;
    const next = tick(room.state, now);
    if (next === room.state || (await save(db, room, next))) return roomView(next === room.state ? room : { ...room, state: next, version: room.version + 1 }, userId);
  }
  const room = await loadRoom(db, id);
  return room ? roomView(room, userId) : null;
}

export type MoveResult = { ok: true; view: RoomView } | { ok: false; error: string; view: RoomView | null };

/** Joins as the guest (the first signed-in visitor who is not the host), or plays one move. */
export async function move(db: Db, id: string, userId: string, action: Action | { type: "join"; profile?: number | null }, now = Date.now()): Promise<MoveResult> {
  for (let i = 0; i < 4; i++) {
    const room = await loadRoom(db, id);
    if (!room) return { ok: false, error: "room", view: null };
    let state = tick(room.state, now);
    let guestId = room.guestId;
    let guestProfile = room.profiles[1];
    try {
      if (action.type === "join") {
        if (room.guestId || room.hostId === userId) return { ok: false, error: "full", view: roomView(room, userId) };
        guestId = userId;
        guestProfile = action.profile ?? null;
        state = join(state, now);
      } else {
        const side = sideOf(room, userId);
        if (side === null) return { ok: false, error: "viewer", view: roomView(room, userId) };
        state = apply(state, side, action, now);
      }
    } catch (e) {
      if (e instanceof DraftError) return { ok: false, error: e.message, view: roomView({ ...room, state }, userId) };
      throw e;
    }
    if (await save(db, room, state, guestId, guestProfile)) {
      const fresh = await loadRoom(db, id);
      return { ok: true, view: roomView(fresh ?? { ...room, state, guestId, version: room.version + 1 }, userId) };
    }
  }
  return { ok: false, error: "busy", view: null };
}

/** The rooms an account plays in, newest first, to find them again. */
export async function myRooms(db: Db, userId: string, limit = 5): Promise<{ id: string; opponent: string | null; format: number; updatedAt: string }[]> {
  const rows = await db.query<{ id: string; opponent: string | null; state: DraftState | string; updated_at: string }>(
    `SELECT r.id, CASE WHEN r.host_id = $1 THEN g.name ELSE h.name END AS opponent, r.state, r.updated_at
     FROM draft_rooms r JOIN users h ON h.id = r.host_id LEFT JOIN users g ON g.id = r.guest_id
     WHERE r.host_id = $1 OR r.guest_id = $1 ORDER BY r.updated_at DESC LIMIT $2`,
    [userId, limit],
  );
  return rows.map((r) => ({ id: r.id, opponent: r.opponent, format: (typeof r.state === "string" ? JSON.parse(r.state) : r.state).format, updatedAt: String(r.updated_at) }));
}

export type ProfileSeries = {
  id: string;
  tournament: string | null;
  format: number;
  /** This profile's wins and the opponent's. */
  score: [number, number];
  won: boolean;
  opponent: { name: string; profile: number | null };
  games: { map: string; civ: string; vsCiv: string; won: boolean }[];
  finishedAt: string;
};

/**
 * Finished draft series played with this aoe4world profile, newest first. Only the profile the player chose for that
 * series: an account's other profiles never show it. Only confirmed games (both players agreed on the winner).
 */
export async function profileSeries(db: Db, profileId: number, limit = 30): Promise<ProfileSeries[]> {
  const rows = await db.query<Row & { finished_at: string; host_game_name: string | null; guest_game_name: string | null }>(
    `SELECT r.id, r.host_id, r.guest_id, h.name AS host_name, g.name AS guest_name, r.state, r.version, r.tournament, r.host_profile,
       r.guest_profile, r.finished_at,
       (SELECT a.name FROM game_accounts a WHERE a.user_id = r.host_id AND a.game = 'aoe4' AND a.profile_id = r.host_profile LIMIT 1) AS host_game_name,
       (SELECT a.name FROM game_accounts a WHERE a.user_id = r.guest_id AND a.game = 'aoe4' AND a.profile_id = r.guest_profile LIMIT 1) AS guest_game_name
     FROM draft_rooms r JOIN users h ON h.id = r.host_id LEFT JOIN users g ON g.id = r.guest_id
     WHERE r.finished_at IS NOT NULL AND (r.host_profile = $1 OR r.guest_profile = $1)
     ORDER BY r.finished_at DESC LIMIT $2`,
    [profileId, limit],
  );
  return rows.map((r) => {
    const room = toRoom(r);
    const me: Side = room.profiles[0] === profileId ? 0 : 1;
    const them: Side = me === 0 ? 1 : 0;
    const played = room.state.games.filter((g) => g.winner !== null && g.civs);
    const score: [number, number] = [played.filter((g) => g.winner === me).length, played.filter((g) => g.winner === them).length];
    const gameName = them === 0 ? r.host_game_name : r.guest_game_name;
    return {
      id: room.id, tournament: room.tournament, format: room.state.format, score, won: score[0] > score[1],
      opponent: { name: gameName ?? (them === 0 ? room.hostName : room.guestName) ?? "…", profile: room.profiles[them] },
      games: played.map((g) => ({ map: g.map, civ: g.civs![me], vsCiv: g.civs![them], won: g.winner === me })),
      finishedAt: String(r.finished_at),
    };
  });
}
