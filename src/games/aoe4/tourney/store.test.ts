import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { createRoom, move, readRoom } from "@/games/aoe4/draft/store";
import { phase, type DraftState } from "@/games/aoe4/draft/engine";
import { boardOf, createTourney, loadTourney, deleteTourney, mayJoinRoom, myTourneys, openRoom, ownerAction, register, report, syncRoom, tourneysOf, unregister, type CreateOptions } from "./store";

const MAPS = ["dry-arabia", "gorge", "cliffside", "himeyama", "altai"];
const CIVS = Array.from({ length: 22 }, (_, i) => `civ${i}`);
const options: CreateOptions = { name: "  Coupe  1DIFF ", kind: "single", teamSize: 1, bestOf: 1, timer: 0, civBans: 0, mapPool: MAPS };

let db: Db;
let users: string[];
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
  await migrate(db);
  users = [];
  for (const name of ["Orga", "Alice", "Bob", "Chloé", "Dan"]) users.push((await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ($1) RETURNING id`, [name]))[0].id);
});
const state = async (id: string) => (await loadTourney(db, id))!.state;

/** Plays a whole BO1 room: both pick, both snipe, both report the host as winner. */
async function playRoom(room: string, host: string, guest: string, joins = true) {
  const draftOf = async () => ((await db.query<{ state: DraftState | string }>(`SELECT state FROM draft_rooms WHERE id = $1`, [room]))[0].state as DraftState);
  if (joins) expect((await move(db, room, guest, { type: "join" })).ok).toBe(true);
  for (let guard = 0; guard < 40; guard++) {
    const raw = await draftOf();
    const draft = typeof raw === "string" ? (JSON.parse(raw) as DraftState) : raw;
    const p = phase(draft);
    if (p.kind === "done") return;
    if (p.kind === "step") {
      const who = p.step.side === 0 ? host : guest;
      if (p.step.kind === "civBan") {
        // Civilizations 10 and up, so the picks below (0 to 3) stay free.
        const civ = CIVS.slice(10).find((c) => !draft.civBans.flat().includes(c))!;
        expect((await move(db, room, who, { type: "civBan", value: civ })).ok).toBe(true);
        continue;
      }
      const free = draft.mapPool.find((m) => !draft.mapBans.flat().includes(m) && !draft.maps.includes(m))!;
      expect((await move(db, room, who, { type: "map", value: free })).ok).toBe(true);
    } else if (p.kind === "pick2") {
      // In turn: each side takes the next of its two civilizations.
      const mine = p.turn === 0 ? ["civ0", "civ1"] : ["civ2", "civ3"];
      const have = draft.games[p.game].picks[p.turn]?.length ?? 0;
      expect((await move(db, room, p.turn === 0 ? host : guest, { type: "pick", value: mine[have] })).ok).toBe(true);
    } else if (p.kind === "snipe") {
      await move(db, room, host, { type: "snipe", value: "civ2" });
      await move(db, room, guest, { type: "snipe", value: "civ0" });
    } else if (p.kind === "report") {
      await move(db, room, host, { type: "report", winner: 0 });
      await move(db, room, guest, { type: "report", winner: 0 });
    }
  }
  throw new Error("room never ends");
}

describe("tournaments", () => {
  it("shows the public name, not the start of an e-mail address, for older registrations", async () => {
    const [orga, alice] = users;
    await db.query(`UPDATE users SET name = 'alice.test' WHERE id = $1`, [alice]);
    await db.query(`INSERT INTO identities (provider, subject, user_id, label) VALUES ('email', 'Alice.Test@example.com', $1, 'x')`, [alice]);
    const id = (await createTourney(db, orga, options))!;
    await register(db, id, { id: alice, name: "alice.test" });
    const names = (await loadTourney(db, id))!.state.entrants.map((e) => e.name);
    expect(names).toEqual([`Joueur-${alice.replace(/-/g, "").slice(0, 4)}`]);
  });

  it("registers players, lets the organizer seed and start", async () => {
    const [orga, alice, bob, chloe] = users;
    const id = (await createTourney(db, orga, options))!;
    expect((await loadTourney(db, id))!.name).toBe("Coupe 1DIFF");
    expect((await register(db, id, { id: alice, name: "Alice" })).ok).toBe(true);
    expect(await register(db, id, { id: alice, name: "Alice" })).toEqual({ ok: false, error: "already" });
    await register(db, id, { id: bob, name: "Bob" });
    await register(db, id, { id: chloe, name: "Chloé" });
    await unregister(db, id, chloe);
    // Only the organizer adds a name by hand, reorders or starts.
    expect(await ownerAction(db, id, alice, { type: "start" })).toEqual({ ok: false, error: "forbidden" });
    await ownerAction(db, id, orga, { type: "add", name: "Invité" });
    await ownerAction(db, id, orga, { type: "move", index: 2, by: -1 });
    expect((await state(id)).entrants.map((e) => e.name)).toEqual(["Alice", "Invité", "Bob"]);
    expect((await ownerAction(db, id, orga, { type: "start" })).ok).toBe(true);
    expect(await register(db, id, { id: chloe, name: "Chloé" })).toEqual({ ok: false, error: "started" });
    expect((await myTourneys(db, bob)).map((t) => [t.name, t.mine])).toEqual([["Coupe 1DIFF", false]]);
    expect((await myTourneys(db, orga))[0].mine).toBe(true);
  });

  it("refuses a start with too few entrants and a tournament without enough maps", async () => {
    const [orga, alice] = users;
    expect(await createTourney(db, orga, { ...options, bestOf: 5, mapPool: MAPS.slice(0, 3) })).toBeNull();
    const id = (await createTourney(db, orga, { ...options, kind: "double" }))!;
    await register(db, id, { id: alice, name: "Alice" });
    expect(await ownerAction(db, id, orga, { type: "start" })).toEqual({ ok: false, error: "few" });
  });

  it("takes scores from the organizer, and locks one a later match rests on", async () => {
    const [orga, alice, bob, chloe, dan] = users;
    const id = (await createTourney(db, orga, { ...options, bestOf: 3 }))!;
    for (const [u, name] of [[alice, "Alice"], [bob, "Bob"], [chloe, "Chloé"], [dan, "Dan"]]) await register(db, id, { id: u, name });
    await ownerAction(db, id, orga, { type: "start" });
    expect(await report(db, id, alice, "W1-1", [2, 0])).toEqual({ ok: false, error: "forbidden" });
    expect(await report(db, id, orga, "W1-1", [1, 1])).toEqual({ ok: false, error: "score" });
    expect((await report(db, id, orga, "W1-1", [2, 1])).ok).toBe(true);
    expect((await report(db, id, orga, "W1-2", [0, 2])).ok).toBe(true);
    expect(await report(db, id, orga, "W2-1", [2, 0])).toEqual({ ok: true, value: undefined });
    expect(await report(db, id, orga, "W1-1", [0, 2])).toEqual({ ok: false, error: "locked" });
    expect(boardOf(await state(id))!.champion).toBe(0);
    // Clearing the final frees the semi-final again.
    await report(db, id, orga, "W2-1", null);
    expect((await report(db, id, orga, "W1-1", [0, 2])).ok).toBe(true);
  });

  it("fills the tree from a draft room played by the two entrants", async () => {
    const [orga, alice, bob, chloe, dan] = users;
    const id = (await createTourney(db, orga, options))!;
    for (const [u, name] of [[alice, "Alice"], [bob, "Bob"], [chloe, "Chloé"], [dan, "Dan"]]) await register(db, id, { id: u, name });
    await ownerAction(db, id, orga, { type: "start" });
    // Seeds 1 and 4 meet first: Alice and Dan. Bob is not in that match.
    expect(await openRoom(db, id, bob, "W1-1", CIVS)).toEqual({ ok: false, error: "notYou" });
    const opened = await openRoom(db, id, dan, "W1-1", CIVS);
    const room = opened.ok ? opened.value : "";
    expect(room).toMatch(/^[a-z2-9]{10}$/);
    // Asking again gives the same room, to either entrant.
    expect(await openRoom(db, id, alice, "W1-1", CIVS)).toEqual({ ok: true, value: room });
    expect(await mayJoinRoom(db, room, bob)).toBe(false);
    expect(await mayJoinRoom(db, room, alice)).toBe(true);
    await playRoom(room, dan, alice);
    await syncRoom(db, room);
    const board = boardOf(await state(id))!;
    const m = board.matches.find((x) => x.id === "W1-1")!;
    // Dan hosted and won 1-0; the match lists Alice first.
    expect(m.entrants).toEqual([0, 3]);
    expect(m.score).toEqual([0, 1]);
    expect(m.winner).toBe(3);
  });

  // The whole path of a tournament match, two players and a stranger (asked by Martin before lot 60, 23/12).
  it.each([[0, 0], [2, 2], [4, 4], [null, 1]] as const)("plays a match room with %s civilization bans a side, and the score goes up", async (civBans, each) => {
    const [orga, alice, bob, chloe] = users;
    const id = (await createTourney(db, orga, { ...options, civBans }))!;
    await register(db, id, { id: alice, name: "Alice" });
    await register(db, id, { id: bob, name: "Bob" });
    await ownerAction(db, id, orga, { type: "start" });
    const match = boardOf(await state(id))!.matches[0].id;
    // Neither the organizer nor a stranger can open the room of a match they do not play.
    expect(await openRoom(db, id, orga, match, CIVS)).toEqual({ ok: false, error: "notYou" });
    expect(await openRoom(db, id, chloe, match, CIVS)).toEqual({ ok: false, error: "notYou" });
    const opened = await openRoom(db, id, alice, match, CIVS);
    const room = opened.ok ? opened.value : "";
    // A stranger may neither take the second seat nor play a move; they only watch.
    expect(await mayJoinRoom(db, room, chloe)).toBe(false);
    expect(await move(db, room, chloe, { type: "map", value: MAPS[0] })).toMatchObject({ ok: false, error: "viewer" });
    expect(await mayJoinRoom(db, room, bob)).toBe(true);
    expect((await move(db, room, bob, { type: "join" })).ok).toBe(true);
    // A second join is refused: the seat is taken.
    expect((await move(db, room, chloe, { type: "join" })).ok).toBe(false);
    // Leaving and coming back in the middle: the room is read again as it was, for both players.
    const before = await readRoom(db, room, alice);
    const again = await readRoom(db, room, alice);
    expect(again?.draft).toEqual(before?.draft);
    expect((await readRoom(db, room, bob))?.me).toBe(1);
    expect((await readRoom(db, room, chloe))?.me).toBeNull();
    // playRoom joins the guest itself: here Bob is already in, so play from the current state.
    await playRoom(room, alice, bob, false);
    const final = ((await db.query<{ state: DraftState | string }>(`SELECT state FROM draft_rooms WHERE id = $1`, [room]))[0].state) as DraftState | string;
    const draft = typeof final === "string" ? (JSON.parse(final) as DraftState) : final;
    expect(draft.civBans.map((b) => b.length)).toEqual([each, each]);
    await syncRoom(db, room);
    const m = boardOf(await state(id))!.matches.find((x) => x.id === match)!;
    expect(m.winner).toBe(0);
    expect(m.score?.slice().sort()).toEqual([0, 1]);
  });

  it("lets only the organizer delete: rooms in progress go, finished series stay without their link", async () => {
    const [orga, alice, bob, chloe, dan] = users;
    const id = (await createTourney(db, orga, options))!;
    for (const [u, name] of [[alice, "Alice"], [bob, "Bob"], [chloe, "Chloé"], [dan, "Dan"]]) await register(db, id, { id: u, name });
    await ownerAction(db, id, orga, { type: "start" });
    const played = await openRoom(db, id, dan, "W1-1", CIVS);
    const playedRoom = played.ok ? played.value : "";
    await playRoom(playedRoom, dan, alice);
    const open = await openRoom(db, id, bob, "W1-2", CIVS);
    const openRoomId = open.ok ? open.value : "";
    // A room that has nothing to do with the tournament.
    const other = await createRoom(db, alice, { format: 1, timer: 0, mapPool: MAPS, civPool: CIVS });
    expect(await deleteTourney(db, id, alice)).toEqual({ ok: false, error: "forbidden" });
    expect(await loadTourney(db, id)).not.toBeNull();
    expect(await deleteTourney(db, id, orga)).toEqual({ ok: true, value: undefined });
    expect(await loadTourney(db, id)).toBeNull();
    const rooms = await db.query<{ id: string; tourney: string | null }>(`SELECT id, tourney FROM draft_rooms ORDER BY id`);
    expect(rooms.map((r) => r.id).sort()).toEqual([playedRoom, other].sort());
    expect(rooms.every((r) => r.tourney === null)).toBe(true);
    expect(rooms.some((r) => r.id === openRoomId)).toBe(false);
    expect(await deleteTourney(db, id, orga)).toEqual({ ok: false, error: "notFound" });
    expect(await myTourneys(db, orga)).toEqual([]);
  });

  it("lists a profile's tournaments, and an account's with those it only organizes", async () => {
    const [orga, alice, bob] = users;
    const id = (await createTourney(db, orga, options))!;
    await register(db, id, { id: alice, name: "Alice" }, { profile: 111 });
    await register(db, id, { id: bob, name: "Bob" });
    expect((await tourneysOf(db, { profile: 111 })).map((t) => t.id)).toEqual([id]);
    expect(await tourneysOf(db, { profile: 222 })).toEqual([]);
    expect((await tourneysOf(db, { userId: bob })).map((t) => t.id)).toEqual([id]);
    const mine = await tourneysOf(db, { userId: orga });
    expect(mine.map((t) => t.id)).toEqual([id]);
    expect(mine[0].state.entrants.findIndex((e) => e.userId === orga)).toBe(-1);
  });
});
