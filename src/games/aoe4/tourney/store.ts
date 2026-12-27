import { randomBytes } from "node:crypto";
import type { Db } from "@/core/db";
import { publicNameSql } from "@/core/account/public-name";
import { CIV_BAN_CHOICES, FORMATS, TEAM_SIZES, seriesWinner, wins, type DraftState, type Format, type TeamSize } from "@/games/aoe4/draft/engine";
import { createRoom } from "@/games/aoe4/draft/store";
import { canEdit, compute, KINDS, MAX_ENTRANTS, MIN_ENTRANTS, validScore, type Board, type Config, type Kind, type Match, type Results, type Score } from "./engine";

/**
 * AoE IV tournaments (Martin, 22/12): an organizer picks a format, players register with their 1DIFF account, and each match
 * can be played in a draft room whose final score fills the tree by itself. The organizer can also enter any score by hand
 * (a player without an account, a match played without the draft).
 */

/** One entrant: a player, or a team under its captain's account. `userId` is null for a name the organizer typed. */
export type Entrant = { name: string; userId: string | null; profile: number | null };
export type RoomLink = { room: string; /** The entrant who opened it: the room's host side. */ host: number };

export type TourneyState = {
  v: 1;
  config: Config;
  teamSize: TeamSize;
  bestOf: Format;
  /** Length of the match that decides the title, when the organizer wants it longer. */
  finalBestOf: Format;
  timer: number;
  civBans: number | null;
  mapPool: string[];
  /** In seed order once started; in registration order before. */
  entrants: Entrant[];
  started: boolean;
  results: Results;
  rooms: Record<string, RoomLink>;
};

export type Tourney = { id: string; ownerId: string; ownerName: string; name: string; state: TourneyState; version: number };

export const MAX_NAME = 60;
export const cleanName = (name: unknown, max = MAX_NAME) => String(name ?? "").replace(/\s+/g, " ").trim().slice(0, max);

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
/** Tournament codes start with "t" and are 9 characters long: never mistaken for a room code (10). */
export const isTourneyId = (id: string) => /^t[a-z2-9]{8}$/.test(id);
const newId = () => `t${[...randomBytes(8)].map((b) => ALPHABET[b % ALPHABET.length]).join("")}`;

export type CreateOptions = {
  name: string; kind: Kind; teamSize: number; bestOf: number; finalBestOf?: number; timer: number; civBans?: number | null; mapPool: string[];
  thirdPlace?: boolean; groups?: number; qualify?: number; rounds?: number;
};

/** The options an organizer may send, cleaned; null when something does not hold. */
export function cleanOptions(o: CreateOptions): { name: string; state: TourneyState } | null {
  const name = cleanName(o.name);
  const fits = <T extends number>(list: readonly T[], v: number): v is T => (list as readonly number[]).includes(v);
  if (!name || !(KINDS as readonly string[]).includes(o.kind) || !fits(FORMATS, o.bestOf) || !fits(TEAM_SIZES, o.teamSize)) return null;
  const finalBestOf = o.finalBestOf !== undefined && fits(FORMATS, o.finalBestOf) && o.finalBestOf >= o.bestOf ? o.finalBestOf : o.bestOf;
  const mapPool = [...new Set(o.mapPool)];
  // The longest series must find its maps.
  if (mapPool.length < finalBestOf) return null;
  const int = (v: number | undefined, min: number, max: number) => (Number.isInteger(v) && v! >= min && v! <= max ? v : undefined);
  const config: Config = { kind: o.kind };
  if ((o.kind === "single" || o.kind === "groups") && o.thirdPlace) config.thirdPlace = true;
  if (o.kind === "groups") [config.groups, config.qualify] = [int(o.groups, 1, 16), o.qualify === 1 ? 1 : 2];
  if (o.kind === "swiss") config.rounds = int(o.rounds, 1, 9);
  return {
    name,
    state: {
      v: 1, config, teamSize: o.teamSize, bestOf: o.bestOf, finalBestOf, timer: Math.max(0, Math.min(300, Math.round(o.timer) || 0)),
      civBans: fits(CIV_BAN_CHOICES, o.civBans ?? -1) ? (o.civBans as number) : null, mapPool, entrants: [], started: false, results: {}, rooms: {},
    },
  };
}

export async function createTourney(db: Db, ownerId: string, options: CreateOptions): Promise<string | null> {
  const clean = cleanOptions(options);
  if (!clean) return null;
  const id = newId();
  await db.query(`INSERT INTO tournaments (id, owner_id, name, state) VALUES ($1, $2, $3, $4)`, [id, ownerId, clean.name, JSON.stringify(clean.state)]);
  return id;
}

type Row = { id: string; owner_id: string; owner_name: string; name: string; state: TourneyState | string; version: number };
const toTourney = (r: Row): Tourney => ({
  id: r.id, ownerId: r.owner_id, ownerName: r.owner_name, name: r.name, version: Number(r.version),
  state: typeof r.state === "string" ? (JSON.parse(r.state) as TourneyState) : r.state,
});

/**
 * Older registrations stored the account name as it was then, which could be the start of the account's e-mail address.
 * When an entrant's stored name is that, the public name of the account is shown instead (the stored sheet is not touched,
 * and the address stays in the database query: only the comparison result is used here).
 */
async function scrubEntrants(db: Db, list: Tourney[]): Promise<Tourney[]> {
  const ids = [...new Set(list.flatMap((t) => t.state.entrants.map((e) => e.userId).filter((u): u is string => !!u)))];
  if (!ids.length) return list;
  const rows = await db.query<{ id: string; pub: string; local: string | null }>(
    `SELECT u.id, ${publicNameSql("u")} AS pub, (SELECT lower(split_part(i.subject, '@', 1)) FROM identities i WHERE i.user_id = u.id AND i.provider = 'email' LIMIT 1) AS local
     FROM users u WHERE u.id = ANY($1::uuid[])`,
    [ids],
  );
  const by = new Map(rows.map((r) => [r.id, r]));
  for (const t of list) {
    for (const e of t.state.entrants) {
      const r = e.userId ? by.get(e.userId) : undefined;
      if (r?.local && e.name.toLowerCase() === r.local.slice(0, 40)) e.name = r.pub;
    }
  }
  return list;
}

export async function loadTourney(db: Db, id: string): Promise<Tourney | null> {
  if (!isTourneyId(id)) return null;
  const rows = await db.query<Row>(`SELECT t.id, t.owner_id, ${publicNameSql("u")} AS owner_name, t.name, t.state, t.version FROM tournaments t JOIN users u ON u.id = t.owner_id WHERE t.id = $1`, [id]);
  return rows[0] ? (await scrubEntrants(db, [toTourney(rows[0])]))[0] : null;
}

export const boardOf = (s: TourneyState): Board | null => (s.started ? compute(s.config, s.entrants.length, s.results) : null);
export const bestOfFor = (s: TourneyState, board: Board, matchId: string): Format => (matchId === board.finalId ? s.finalBestOf : s.bestOf);

export type TourneyError = "notFound" | "forbidden" | "started" | "notStarted" | "full" | "already" | "name" | "few" | "match" | "locked" | "score" | "busy" | "notYou";
export type Outcome<T = undefined> = { ok: true; value: T } | { ok: false; error: TourneyError };
const fail = (error: TourneyError): { ok: false; error: TourneyError } => ({ ok: false, error });

/**
 * Reads, changes and saves, again if someone else saved in between (version check): two scores entered at the same
 * instant both land.
 */
async function change<T>(db: Db, id: string, fn: (t: Tourney) => Outcome<T> | Promise<Outcome<T>>): Promise<Outcome<T>> {
  for (let i = 0; i < 4; i++) {
    const t = await loadTourney(db, id);
    if (!t) return fail("notFound");
    const before = JSON.stringify(t.state);
    const out = await fn(t);
    if (!out.ok) return out;
    const after = JSON.stringify(t.state);
    if (after === before) return out;
    const rows = await db.query(`UPDATE tournaments SET state = $3, version = version + 1, updated_at = now() WHERE id = $1 AND version = $2 RETURNING version`, [id, t.version, after]);
    if (rows.length === 1) return out;
  }
  return fail("busy");
}
const done = <T>(value: T): Outcome<T> => ({ ok: true, value });
const maxEntrants = (s: TourneyState) => MAX_ENTRANTS[s.config.kind];

// ---------- Before the start: entrants ----------

/** A player registers themselves (the name shown is their account's, or their team's). */
export function register(db: Db, id: string, user: { id: string; name: string }, opts: { teamName?: string; profile?: number | null } = {}): Promise<Outcome> {
  return change(db, id, (t) => {
    const s = t.state;
    if (s.started) return fail("started");
    if (s.entrants.some((e) => e.userId === user.id)) return fail("already");
    if (s.entrants.length >= maxEntrants(s)) return fail("full");
    const name = (s.teamSize > 1 && cleanName(opts.teamName, 40)) || cleanName(user.name, 40);
    if (!name) return fail("name");
    s.entrants.push({ name, userId: user.id, profile: opts.profile ?? null });
    return done(undefined);
  });
}

export function unregister(db: Db, id: string, userId: string): Promise<Outcome> {
  return change(db, id, (t) => {
    if (t.state.started) return fail("started");
    t.state.entrants = t.state.entrants.filter((e) => e.userId !== userId);
    return done(undefined);
  });
}

/** What only the organizer does before the start: add a name, remove, reorder the seeds, shuffle, start. */
export type OwnerAction =
  | { type: "add"; name: string }
  | { type: "remove"; index: number }
  | { type: "move"; index: number; by: -1 | 1 }
  | { type: "shuffle" }
  | { type: "start" };

export function ownerAction(db: Db, id: string, userId: string, a: OwnerAction, rand: () => number = Math.random): Promise<Outcome> {
  return change(db, id, (t) => {
    const s = t.state;
    if (t.ownerId !== userId) return fail("forbidden");
    if (s.started) return fail("started");
    const list = s.entrants;
    if (a.type === "add") {
      const name = cleanName(a.name, 40);
      if (!name) return fail("name");
      if (list.length >= maxEntrants(s)) return fail("full");
      list.push({ name, userId: null, profile: null });
    } else if (a.type === "remove") {
      if (!list[a.index]) return fail("match");
      list.splice(a.index, 1);
    } else if (a.type === "move") {
      const to = a.index + a.by;
      if (!list[a.index] || !list[to]) return fail("match");
      [list[a.index], list[to]] = [list[to], list[a.index]];
    } else if (a.type === "shuffle") {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    } else {
      if (list.length < MIN_ENTRANTS[s.config.kind]) return fail("few");
      s.started = true;
    }
    return done(undefined);
  });
}

// ---------- Once started: scores and rooms ----------

/** The organizer enters or corrects a score, or clears it (score null). */
export function report(db: Db, id: string, userId: string, matchId: string, score: Score | null): Promise<Outcome> {
  return change(db, id, (t) => {
    const s = t.state;
    if (t.ownerId !== userId) return fail("forbidden");
    const board = boardOf(s);
    if (!board) return fail("notStarted");
    if (!board.matches.some((m) => m.id === matchId)) return fail("match");
    if (!canEdit(board, matchId)) return fail("locked");
    if (score === null) delete s.results[matchId];
    else {
      if (!validScore(score, bestOfFor(s, board, matchId))) return fail("score");
      s.results[matchId] = [score[0], score[1]];
    }
    return done(undefined);
  });
}

/**
 * Opens the draft room of a match for one of its two entrants (or returns the one already open). The room takes the
 * tournament's settings; its final score will fill the tree.
 */
export function openRoom(db: Db, id: string, userId: string, matchId: string, civPool: string[]): Promise<Outcome<string>> {
  return change(db, id, async (t) => {
    const s = t.state;
    const board = boardOf(s);
    const m = board?.matches.find((x) => x.id === matchId);
    if (!board || !m) return fail("match");
    const side = m.entrants.findIndex((e) => e !== null && s.entrants[e].userId === userId);
    if (side < 0) return fail("notYou");
    if (s.rooms[matchId]) return done(s.rooms[matchId].room);
    if (m.status !== "ready") return fail("locked");
    const me = s.entrants[m.entrants[side]!];
    const room = await createRoom(db, userId, {
      format: bestOfFor(s, board, matchId), timer: s.timer, mapPool: s.mapPool, civPool, teamSize: s.teamSize, civBans: s.civBans,
      teamName: s.teamSize > 1 ? me.name : null, tournament: t.name, profile: me.profile,
    });
    await db.query(`UPDATE draft_rooms SET tourney = $2, tourney_match = $3 WHERE id = $1`, [room, t.id, matchId]);
    s.rooms[matchId] = { room, host: m.entrants[side]! };
    return done(room);
  });
}

/** In a tournament room, only the other entrant of the match may take the second seat. */
export async function mayJoinRoom(db: Db, roomId: string, userId: string): Promise<boolean> {
  const rows = await db.query<{ tourney: string | null; tourney_match: string | null }>(`SELECT tourney, tourney_match FROM draft_rooms WHERE id = $1`, [roomId]);
  const link = rows[0];
  if (!link?.tourney || !link.tourney_match) return true;
  const t = await loadTourney(db, link.tourney);
  const m = t && boardOf(t.state)?.matches.find((x) => x.id === link.tourney_match);
  if (!t || !m) return false;
  return m.entrants.some((e) => e !== null && t.state.entrants[e].userId === userId);
}

/** The room as a visitor may see it: in a tournament room, the "join" seat is offered to the match's other entrant only. */
export async function withSeat<V extends { id: string; canJoin: boolean }>(db: Db, view: V, userId: string | null): Promise<V> {
  if (!view.canJoin || !userId) return view;
  return (await mayJoinRoom(db, view.id, userId).catch(() => true)) ? view : { ...view, canJoin: false };
}

/** The score of a finished room, in the order the match lists its entrants; null while the series is not over. */
function roomScore(m: Match, link: RoomLink, draft: DraftState): Score | null {
  if (seriesWinner(draft) === null) return null;
  const [host, guest] = wins(draft);
  return m.entrants[0] === link.host ? [host, guest] : [guest, host];
}

/** Copies the score of every finished room into the tree. Called when the tournament is read and when a room ends. */
export async function syncRooms(db: Db, id: string): Promise<void> {
  const t = await loadTourney(db, id);
  if (!t || !t.state.started) return;
  const open = Object.entries(t.state.rooms).filter(([matchId]) => !t.state.results[matchId]);
  if (!open.length) return;
  const rows = await db.query<{ id: string; state: DraftState | string }>(`SELECT id, state FROM draft_rooms WHERE id = ANY($1::text[]) AND finished_at IS NOT NULL`, [open.map(([, l]) => l.room)]);
  if (!rows.length) return;
  const drafts = new Map(rows.map((r) => [r.id, typeof r.state === "string" ? (JSON.parse(r.state) as DraftState) : r.state]));
  await change(db, id, (fresh) => {
    const s = fresh.state;
    const board = boardOf(s);
    if (!board) return fail("notStarted");
    for (const [matchId, link] of Object.entries(s.rooms)) {
      const draft = drafts.get(link.room);
      const m = board.matches.find((x) => x.id === matchId);
      // A score entered by hand stays; a room whose match no longer waits for a score is left alone.
      if (!draft || !m || m.status !== "ready" || s.results[matchId]) continue;
      const score = roomScore(m, link, draft);
      if (score) s.results[matchId] = score;
    }
    return done(undefined);
  });
}

/** After a room move: if the room belongs to a tournament, bring its tree up to date. */
export async function syncRoom(db: Db, roomId: string): Promise<void> {
  const rows = await db.query<{ tourney: string | null }>(`SELECT tourney FROM draft_rooms WHERE id = $1`, [roomId]);
  if (rows[0]?.tourney) await syncRooms(db, rows[0].tourney);
}

/**
 * The organizer deletes their tournament, started or not. Its draft rooms still being played go with it; the finished ones
 * stay as plain series (they are on the players' profiles) and only lose their link to the tree.
 */
export async function deleteTourney(db: Db, id: string, userId: string): Promise<Outcome> {
  const t = await loadTourney(db, id);
  if (!t) return fail("notFound");
  if (t.ownerId !== userId) return fail("forbidden");
  await db.query(`DELETE FROM draft_rooms WHERE tourney = $1 AND finished_at IS NULL`, [id]);
  await db.query(`UPDATE draft_rooms SET tourney = NULL, tourney_match = NULL WHERE tourney = $1`, [id]);
  await db.query(`DELETE FROM tournaments WHERE id = $1 AND owner_id = $2`, [id, userId]);
  return done(undefined);
}

/** The tournaments an account organizes or plays in, newest first. */
export async function myTourneys(db: Db, userId: string, limit = 10): Promise<{ id: string; name: string; kind: Kind; entrants: number; started: boolean; mine: boolean }[]> {
  const rows = await db.query<Row>(
    `SELECT t.id, t.owner_id, ${publicNameSql("u")} AS owner_name, t.name, t.state, t.version FROM tournaments t JOIN users u ON u.id = t.owner_id
     WHERE t.owner_id = $1 OR t.state->'entrants' @> $2::jsonb ORDER BY t.updated_at DESC LIMIT $3`,
    [userId, JSON.stringify([{ userId }]), limit],
  );
  return rows.map(toTourney).map((t) => ({ id: t.id, name: t.name, kind: t.state.config.kind, entrants: t.state.entrants.length, started: t.state.started, mine: t.ownerId === userId }));
}

/**
 * Whole tournaments for the "Tournois" page of a profile: those an account plays in or organizes, or those one aoe4world
 * profile is registered in. Newest first.
 */
export async function tourneysOf(db: Db, who: { userId: string } | { profile: number }, limit = 30): Promise<Tourney[]> {
  const rows =
    "userId" in who
      ? await db.query<Row>(
          `SELECT t.id, t.owner_id, ${publicNameSql("u")} AS owner_name, t.name, t.state, t.version FROM tournaments t JOIN users u ON u.id = t.owner_id
           WHERE t.owner_id = $1 OR t.state->'entrants' @> $2::jsonb ORDER BY t.updated_at DESC LIMIT $3`,
          [who.userId, JSON.stringify([{ userId: who.userId }]), limit],
        )
      : await db.query<Row>(
          `SELECT t.id, t.owner_id, ${publicNameSql("u")} AS owner_name, t.name, t.state, t.version FROM tournaments t JOIN users u ON u.id = t.owner_id
           WHERE t.state->'entrants' @> $1::jsonb ORDER BY t.updated_at DESC LIMIT $2`,
          [JSON.stringify([{ profile: who.profile }]), limit],
        );
  return scrubEntrants(db, rows.map(toTourney));
}
