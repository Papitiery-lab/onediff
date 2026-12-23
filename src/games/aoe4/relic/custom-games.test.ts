import { deflateSync } from "node:zlib";
import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { customGames, customRecord, trainings, type CustomGame, type RelicHistory } from "./custom-games";
import { listCustomGames, saveCustomGames } from "./store";

const pack = (text: string) => deflateSync(Buffer.concat([Buffer.from([4, 0, 0, 0]), Buffer.from(text)])).toString("base64");
const slots = (civs: number[]) => pack(JSON.stringify([...civs.map((raceID, i) => ({ "profileInfo.id": i + 1, raceID })), { "profileInfo.id": -1, raceID: 0 }]) + "\0");
const options = pack('{"mapType":1,"mapName":"highview","localizedMapName":"Vue d\'en haut"}');
const result = (profile_id: number, teamid: number, resulttype: number, civilization_id: number) => ({ profile_id, teamid, resulttype, civilization_id });
const match = (id: number, over: Record<string, unknown> = {}) => ({
  id,
  matchtype_id: 0,
  startgametime: 1000 + id,
  completiontime: 2000 + id,
  options,
  slotinfo: slots([133008, 9003910]),
  matchhistoryreportresults: [result(8708795, 0, 1, 133008), result(8916202, 1, 0, 9003910)],
  ...over,
});
const history = (stats: unknown[]): RelicHistory => ({
  matchHistoryStats: stats as never,
  profiles: [
    { profile_id: 8916202, alias: "Papitiery" },
    { profile_id: 8708795, alias: "Algea" },
  ],
});

describe("customGames", () => {
  it("reads a game between two players: civs, map, winner, newest first", () => {
    const games = customGames(history([match(1), match(2)]));
    expect(games.map((g) => g.id)).toEqual([2, 1]);
    expect(games[0]).toMatchObject({ duration: 1000, map: "high-view", mapName: "Vue d'en haut" });
    expect(games[0].players).toEqual([
      { profileId: 8708795, name: "Algea", civ: "rus", team: 0, won: true },
      { profileId: 8916202, name: "Papitiery", civ: "jin_dynasty", team: 1, won: false },
    ]);
  });

  it("leaves out ranked games, games of a few seconds, games against the AI and games without a winner", () => {
    const games = customGames(
      history([
        match(1, { matchtype_id: 1 }),
        match(2, { completiontime: 1002 + 60 }),
        match(3, { slotinfo: slots([133008, 9003910, 106553]) }),
        match(4, { matchhistoryreportresults: [result(8708795, 0, 1, 133008), result(-1, 1, 0, 9003910)] }),
        match(5, { matchhistoryreportresults: [result(8708795, 0, 0, 133008), result(8916202, 1, 0, 9003910)] }),
        match(6, { matchhistoryreportresults: [result(8708795, 0, 1, 133008), result(8916202, 0, 1, 9003910)] }),
        match(7, { slotinfo: "not base64 zlib" }),
      ]),
    );
    expect(games.map((g) => g.id)).toEqual([7]);
  });

  it("keeps an unknown map by the name the game gives, and an unknown civ empty", () => {
    const [g] = customGames(history([match(1, { options: pack('{"mapName":"my_mod_map","localizedMapName":"Ma carte"}'), matchhistoryreportresults: [result(8708795, 0, 1, 42), result(8916202, 1, 0, 9003910)] })]));
    expect(g).toMatchObject({ map: null, mapName: "Ma carte" });
    expect(g.players[0].civ).toBeNull();
  });
});

describe("trainings", () => {
  it("counts the one against one games of two players, seen from the first", () => {
    const games = customGames(history([match(1), match(2), match(3, { matchhistoryreportresults: [result(8708795, 0, 0, 133008), result(8916202, 1, 1, 9003910)] })]));
    expect(trainings(games, 8916202, 8708795)).toMatchObject({ games: 3, wins: 1 });
    expect(trainings(games, 8708795, 8916202)).toMatchObject({ games: 3, wins: 2 });
    expect(trainings(games, 8916202, 1).games).toBe(0);
  });
});

describe("saved custom games", () => {
  it("keeps every game read once, for each of its players", async () => {
    const pg = new PGlite();
    const db: Db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
    await migrate(db);
    await migrate(db);
    await saveCustomGames(db, customGames(history([match(1), match(2)])));
    // A later read no longer lists game 1 and brings game 3.
    await saveCustomGames(db, customGames(history([match(2), match(3)])));
    const mine = await listCustomGames(db, 8916202);
    expect(mine.map((g) => g.id)).toEqual([3, 2, 1]);
    expect(mine[0].players[0]).toEqual({ profileId: 8708795, name: "Algea", civ: "rus", team: 0, won: true });
    expect(mine[0].startedAt).toBe(1003);
    expect((await listCustomGames(db, 8708795)).length).toBe(3);
    expect(await listCustomGames(db, 1)).toEqual([]);
  });
});

describe("custom games record", () => {
  const game = (id: number, map: string | null, mine: string, won: boolean, foes: number[] = [2]): CustomGame => ({
    id, startedAt: id, duration: 600, map, mapName: map ?? "Carte maison",
    players: [{ profileId: 1, name: "moi", civ: mine, team: 0, won }, ...foes.map((f) => ({ profileId: f, name: `p${f}`, civ: "french", team: 1, won: !won }))],
  });

  it("counts wins and losses in total, by opponent, by civilization played and by map", () => {
    const played = [game(1, "dry_arabia", "rus", true), game(2, "dry_arabia", "rus", false), game(3, null, "english", true, [3]), game(4, "gorge", "rus", true, [2, 3])].map((g) => ({ game: g, account: 1 }));
    const r = customRecord(played);
    expect([r.games, r.wins]).toEqual([4, 3]);
    expect(r.opponents.map((o) => [o.profileId, o.games, o.wins])).toEqual([[2, 3, 2], [3, 2, 2]]);
    expect(r.civs.map((c) => [c.key, c.games, c.wins])).toEqual([["rus", 3, 2], ["english", 1, 1]]);
    expect(r.maps.map((m) => [m.key, m.games, m.wins])).toEqual([["dry_arabia", 2, 1], ["Carte maison", 1, 1], ["gorge", 1, 1]]);
  });

  it("reads each game from the account that played it and skips a game the account is not in", () => {
    const g = game(1, "gorge", "rus", true);
    expect(customRecord([{ game: g, account: 2 }])).toMatchObject({ games: 1, wins: 0, civs: [{ key: "french" }], opponents: [{ profileId: 1 }] });
    expect(customRecord([{ game: g, account: 9 }]).games).toBe(0);
  });
});
