import { randomBytes } from "node:crypto";
import type { Db } from "@/core/db";
import { apply, createDraft, DraftError, join, tick, viewFor, type Action, type DraftState, type DraftView, type Format, type Side } from "./engine";

/** One draft room: two 1DIFF accounts, the state as JSON, and a version so two moves at once never overwrite each other. */
export type Room = { id: string; hostId: string; guestId: string | null; hostName: string; guestName: string | null; state: DraftState; version: number };
/** now: the server's clock, so the page counts down from the right time even when the visitor's clock is off. */
export type RoomView = { id: string; names: [string, string | null]; me: Side | null; canJoin: boolean; version: number; now: number; draft: DraftView };

type Row = { id: string; host_id: string; guest_id: string | null; host_name: string; guest_name: string | null; state: DraftState | string; version: number };
const toRoom = (r: Row): Room => ({
  id: r.id, hostId: r.host_id, guestId: r.guest_id, hostName: r.host_name, guestName: r.guest_name,
  state: typeof r.state === "string" ? (JSON.parse(r.state) as DraftState) : r.state, version: Number(r.version),
});

/** Room codes: 10 letters and digits, no look-alikes (0/O, 1/l/I). */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const isRoomId = (id: string) => /^[a-z2-9]{10}$/.test(id);
const newId = () => [...randomBytes(10)].map((b) => ALPHABET[b % ALPHABET.length]).join("");

export async function createRoom(db: Db, hostId: string, opts: { format: Format; timer: number; mapPool: string[]; civPool: string[] }): Promise<string> {
  const state = createDraft(opts);
  // Rooms are kept 30 days after their last move; cleaned here, at no extra cost the rest of the time.
  await db.query(`DELETE FROM draft_rooms WHERE updated_at < now() - interval '30 days'`);
  const id = newId();
  await db.query(`INSERT INTO draft_rooms (id, host_id, state) VALUES ($1, $2, $3)`, [id, hostId, JSON.stringify(state)]);
  return id;
}

export async function loadRoom(db: Db, id: string): Promise<Room | null> {
  if (!isRoomId(id)) return null;
  const rows = await db.query<Row>(
    `SELECT r.id, r.host_id, r.guest_id, h.name AS host_name, g.name AS guest_name, r.state, r.version
     FROM draft_rooms r JOIN users h ON h.id = r.host_id LEFT JOIN users g ON g.id = r.guest_id WHERE r.id = $1`,
    [id],
  );
  return rows[0] ? toRoom(rows[0]) : null;
}

/** Saves only if nobody moved in between; false means someone did (the caller reloads and tries again). */
async function save(db: Db, room: Room, state: DraftState, guestId = room.guestId): Promise<boolean> {
  const rows = await db.query<{ version: number }>(
    `UPDATE draft_rooms SET state = $3, guest_id = $4, version = version + 1, updated_at = now() WHERE id = $1 AND version = $2 RETURNING version`,
    [room.id, room.version, JSON.stringify(state), guestId],
  );
  return rows.length === 1;
}

export const sideOf = (room: Room, userId: string | null): Side | null => (userId && userId === room.hostId ? 0 : userId && userId === room.guestId ? 1 : null);

export function roomView(room: Room, userId: string | null): RoomView {
  const me = sideOf(room, userId);
  return {
    id: room.id, names: [room.hostName, room.guestName], me, version: room.version, now: Date.now(),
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
export async function move(db: Db, id: string, userId: string, action: Action | { type: "join" }, now = Date.now()): Promise<MoveResult> {
  for (let i = 0; i < 4; i++) {
    const room = await loadRoom(db, id);
    if (!room) return { ok: false, error: "room", view: null };
    let state = tick(room.state, now);
    let guestId = room.guestId;
    try {
      if (action.type === "join") {
        if (room.guestId || room.hostId === userId) return { ok: false, error: "full", view: roomView(room, userId) };
        guestId = userId;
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
    if (await save(db, room, state, guestId)) {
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
