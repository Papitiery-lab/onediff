import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { createRoom, move, profileSeries, readRoom } from "./store";

const MAPS = ["a", "b", "c", "d", "e", "f", "g"];
const CIVS = Array.from({ length: 22 }, (_, i) => `civ${i}`);

let db: Db;
let host: string;
let guest: string;
let third: string;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
  await migrate(db);
  const user = async (name: string) => (await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ($1) RETURNING id`, [name]))[0].id;
  [host, guest, third] = [await user("Papitiery"), await user("Algea"), await user("Drumz")];
});

describe("draft rooms", () => {
  it("lets one guest in, shows both names, and keeps viewers out of the moves", async () => {
    const id = await createRoom(db, host, { format: 1, timer: 0, mapPool: MAPS, civPool: CIVS });
    expect((await readRoom(db, id, guest))!.canJoin).toBe(true);
    expect((await move(db, id, host, { type: "join" })).ok).toBe(false);
    const joined = await move(db, id, guest, { type: "join" });
    expect(joined.ok && joined.view.names).toEqual(["Papitiery", "Algea"]);
    expect((await move(db, id, third, { type: "join" })).ok).toBe(false);
    const first = (await readRoom(db, id, third))!;
    expect(first.me).toBeNull();
    expect(first.draft.phase).toEqual({ kind: "step", step: { kind: "mapBan", side: 0 } });
    expect((await move(db, id, third, { type: "map", value: "a" })).ok).toBe(false);
    expect((await move(db, id, guest, { type: "map", value: "a" })).ok).toBe(false);
    expect((await move(db, id, host, { type: "map", value: "a" })).ok).toBe(true);
  });

  it("never lets two moves at once overwrite each other", async () => {
    const id = await createRoom(db, host, { format: 3, timer: 0, mapPool: MAPS, civPool: CIVS });
    await move(db, id, guest, { type: "join" });
    // Same move sent twice at once (double tap): one wins, the other is refused as the map is gone or the turn passed.
    const both = await Promise.all([move(db, id, host, { type: "map", value: "a" }), move(db, id, host, { type: "map", value: "a" })]);
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    expect((await readRoom(db, id, host))!.draft.mapBans[0]).toEqual(["a"]);
  });

  it("plays timed-out choices when someone reads the room", async () => {
    const id = await createRoom(db, host, { format: 1, timer: 5, mapPool: MAPS.slice(0, 3), civPool: CIVS });
    const t0 = Date.now();
    await move(db, id, guest, { type: "join" }, t0);
    const later = (await readRoom(db, id, null, t0 + 3600_000))!;
    expect(later.draft.phase.kind).toBe("report");
    // Spectators see the civs only once both snipes are in, and then they do.
    expect(later.draft.games[0].civs).not.toBeNull();
  });

  it("holds 40 rooms played in parallel", async () => {
    const ids = await Promise.all(Array.from({ length: 40 }, () => createRoom(db, host, { format: 5, timer: 0, mapPool: MAPS, civPool: CIVS })));
    expect(new Set(ids).size).toBe(40);
    await Promise.all(ids.map((id) => move(db, id, guest, { type: "join" })));
    const res = await Promise.all(ids.map((id, i) => move(db, id, host, { type: "map", value: MAPS[i % MAPS.length] })));
    expect(res.every((r) => r.ok)).toBe(true);
    const views = await Promise.all(ids.map((id) => readRoom(db, id, guest)));
    expect(views.every((v) => v?.draft.phase.kind === "step" && v.draft.phase.step.side === 1)).toBe(true);
  });

  it("shows a finished series only on the profile each player chose, with confirmed games only", async () => {
    const id = await createRoom(db, host, { format: 1, timer: 0, mapPool: MAPS.slice(0, 1), civPool: CIVS, tournament: "  Coupe   1DIFF ", profile: 111 });
    await move(db, id, guest, { type: "join", profile: 222 });
    await move(db, id, host, { type: "civBan", value: "civ0" });
    await move(db, id, guest, { type: "civBan", value: "civ1" });
    // Picks in turn: host, guest, guest, host.
    await move(db, id, host, { type: "pick", value: "civ2" });
    await move(db, id, guest, { type: "pick", value: "civ4" });
    await move(db, id, guest, { type: "pick", value: "civ5" });
    await move(db, id, host, { type: "pick", value: "civ3" });
    await move(db, id, host, { type: "snipe", value: "civ4" });
    await move(db, id, guest, { type: "snipe", value: "civ2" });
    await move(db, id, host, { type: "report", winner: 0 });
    // One report only: not finished, so on no profile.
    expect(await profileSeries(db, 111)).toEqual([]);
    await move(db, id, guest, { type: "report", winner: 0 });
    const [mine] = await profileSeries(db, 111);
    expect(mine).toMatchObject({ tournament: "Coupe 1DIFF", score: [1, 0], won: true, opponent: { name: "Algea", profile: 222 } });
    expect(mine.games).toEqual([{ map: "a", civs: ["civ3"], vsCivs: ["civ5"], won: true }]);
    expect((await profileSeries(db, 222))[0]).toMatchObject({ score: [0, 1], won: false });
    // Any other profile, even of the same accounts, shows nothing.
    expect(await profileSeries(db, 333)).toEqual([]);
    // Old unfinished rooms are cleaned, finished series stay.
    await db.query(`UPDATE draft_rooms SET updated_at = now() - interval '60 days'`);
    await createRoom(db, host, { format: 1, timer: 0, mapPool: MAPS, civPool: CIVS });
    expect(await profileSeries(db, 111)).toHaveLength(1);
  });

  it("builds 2v2 teams: a teammate per side, who sees the team's secret picks and gets the series on their profile", async () => {
    const fourth = (await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ('TripToValhalla') RETURNING id`))[0].id;
    const id = await createRoom(db, host, { format: 1, timer: 0, mapPool: MAPS.slice(0, 1), civPool: CIVS, teamSize: 2, teamName: "Les Cavaliers", profile: 1 });
    expect((await move(db, id, third, { type: "joinTeam", side: 0, profile: 3 })).ok).toBe(true);
    // The side is full, and a teammate cannot join twice or become the guest captain.
    expect((await move(db, id, fourth, { type: "joinTeam", side: 0 })).ok).toBe(false);
    expect((await move(db, id, third, { type: "join" })).ok).toBe(false);
    expect((await move(db, id, guest, { type: "join", teamName: "Les Archers", profile: 2 })).ok).toBe(true);
    expect((await move(db, id, fourth, { type: "joinTeam", side: 1, profile: 4 })).ok).toBe(true);
    let v = (await readRoom(db, id, third))!;
    expect(v.teamNames).toEqual(["Les Cavaliers", "Les Archers"]);
    expect(v.mates.map((m) => m.map((x) => x.name))).toEqual([["Drumz"], ["TripToValhalla"]]);
    expect([v.me, v.team]).toEqual([null, 0]);
    // Only captains draft; civ bans come first, then 3 civs each in turn.
    for (let p = v.draft.phase; p.kind === "step"; p = (await readRoom(db, id, host))!.draft.phase) {
      const who = p.step.side === 0 ? host : guest;
      const free = (await readRoom(db, id, who))!.draft.civPool.find((c) => !v.draft.civBans[0].includes(c) && !v.draft.civBans[1].includes(c))!;
      expect((await move(db, id, third, { type: "civBan", value: free })).ok).toBe(false);
      const r = await move(db, id, who, { type: "civBan", value: free });
      expect(r.ok).toBe(true);
      v = r.ok ? r.view : v;
    }
    // Picks in turn, seen by everyone: host, guest, guest, host, host, guest.
    for (const [who, civ] of [[host, "civ10"], [guest, "civ13"], [guest, "civ14"], [host, "civ11"], [host, "civ12"], [guest, "civ15"]]) expect((await move(db, id, who, { type: "pick", value: civ })).ok).toBe(true);
    expect((await readRoom(db, id, third))!.draft.games[0].picks[0]).toEqual(["civ10", "civ11", "civ12"]);
    expect((await readRoom(db, id, fourth))!.draft.games[0].picks[0]).toEqual(["civ10", "civ11", "civ12"]);
    await move(db, id, host, { type: "snipe", value: "civ13" });
    await move(db, id, guest, { type: "snipe", value: "civ10" });
    await move(db, id, host, { type: "report", winner: 0 });
    await move(db, id, guest, { type: "report", winner: 0 });
    const mine = await profileSeries(db, 3);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ won: true, teamSize: 2, opponent: { name: "Les Archers" }, games: [{ civs: ["civ11", "civ12"], vsCivs: ["civ14", "civ15"] }] });
    expect((await profileSeries(db, 4))[0].won).toBe(false);
  });

  it("refuses on the server a civ a 2v2 team already played, and keeps the room as it was", async () => {
    const id = await createRoom(db, host, { format: 3, timer: 0, mapPool: MAPS, civPool: CIVS, teamSize: 2, civBans: 0 });
    await move(db, id, guest, { type: "join" });
    const who = (side: number) => (side === 0 ? host : guest);
    // Plays the map steps, then game 1: picks in turn, snipes, a win for the host.
    for (let v = (await readRoom(db, id, host))!; v.draft.phase.kind !== "report"; v = (await readRoom(db, id, host))!) {
      const p = v.draft.phase;
      if (p.kind === "step") await move(db, id, who(p.step.side), { type: "map", value: MAPS.find((m) => !v.draft.maps.includes(m) && !v.draft.mapBans.flat().includes(m))! });
      else if (p.kind === "pick2") {
        const taken = v.draft.games[p.game].picks.flatMap((x) => (Array.isArray(x) ? x : []));
        await move(db, id, who(p.turn), { type: "pick", value: CIVS.find((c) => !taken.includes(c))! });
      } else if (p.kind === "snipe") {
        for (const side of [0, 1]) await move(db, id, who(side), { type: "snipe", value: (v.draft.games[p.game].picks[1 - side] as string[])[0] });
      }
    }
    await move(db, id, host, { type: "report", winner: 0 });
    await move(db, id, guest, { type: "report", winner: 0 });
    const before = (await readRoom(db, id, guest))!;
    const mine = before.draft.games[0].lineups![1];
    expect(mine).toHaveLength(2);
    // The guest opens game 2 and tries a civ their team just played.
    expect(before.draft.phase).toMatchObject({ kind: "pick2", game: 1, turn: 1 });
    expect((await move(db, id, guest, { type: "pick", value: mine[0] })).ok).toBe(false);
    expect((await readRoom(db, id, guest))!.draft.games[1].picks[1]).toBeNull();
    // A civ the other team played is fine.
    expect((await move(db, id, guest, { type: "pick", value: before.draft.games[0].lineups![0][0] })).ok).toBe(true);
  });
});
