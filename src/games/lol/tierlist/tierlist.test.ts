import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/core/db";
import { collect } from "./collect";
import { countMatches, minGames, ROLES, tierList, type TierMatch } from "./stats";
import { addMatches, countedPatches, knownMatches, loadCounts } from "./store";

const ROLE_LIST = [...ROLES];
/** A game where champions 1..5 (blue) face 6..10 (red); blue wins unless said otherwise. */
function game(id: string, o: { blue?: number[]; red?: number[]; blueWins?: boolean; version?: string; queue?: number; bans?: number[] } = {}): TierMatch {
  const blue = o.blue ?? [1, 2, 3, 4, 5];
  const red = o.red ?? [6, 7, 8, 9, 10];
  const win = o.blueWins ?? true;
  return {
    metadata: { matchId: id },
    info: {
      queueId: o.queue ?? 420,
      gameVersion: o.version ?? "16.23.512.1",
      gameDuration: 1800,
      participants: [
        ...blue.map((c, i) => ({ championId: c, teamPosition: ROLE_LIST[i], win })),
        ...red.map((c, i) => ({ championId: c, teamPosition: ROLE_LIST[i], win: !win })),
      ],
      teams: [{ bans: (o.bans ?? []).map((championId) => ({ championId })) }, { bans: [{ championId: -1 }] }],
    },
  };
}

describe("counting games", () => {
  it("counts only ranked solo/duo games of the patch, bans once per game", () => {
    const c = countMatches(
      [game("a", { bans: [50, 50, 51] }), game("b", { version: "16.22.1" }), game("c", { queue: 440 }), game("d", { blueWins: false })],
      "16.23",
    );
    expect(c.matches).toBe(2);
    expect(c.picks.find((p) => p.championId === 1)).toEqual({ championId: 1, role: "TOP", games: 2, wins: 1 });
    expect(c.bans.get(50)).toBe(1);
    expect(c.bans.has(-1)).toBe(false);
  });

  it("ranks a champion that wins more above one that loses more, and ignores tiny samples", () => {
    const games = Array.from({ length: 400 }, (_, i) =>
      game(String(i), { blue: [i % 2 ? 1 : 11, 2, 3, 4, 5], blueWins: i % 2 ? i % 10 !== 1 : i % 10 === 0 }),
    );
    games.push(game("rare", { blue: [99, 2, 3, 4, 5] }));
    const c = countMatches(games, "16.23");
    const tops = tierList(c.picks, c.bans, c.matches).filter((r) => r.role === "TOP");
    expect(minGames(c.matches)).toBe(20);
    const ids = tops.map((r) => r.championId);
    expect(ids.indexOf(1)).toBeLessThan(ids.indexOf(11));
    expect(ids).not.toContain(99);
    expect(tops.find((r) => r.championId === 1)!.winRate).toBeCloseTo(0.8);
  });
});

describe("storage", () => {
  let db: Db;
  beforeEach(() => {
    const pg = new PGlite();
    db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  });

  it("adds each game once, even when sent again", async () => {
    expect(await addMatches(db, [game("a"), game("b", { blueWins: false, bans: [7] })], "16.23")).toBe(2);
    expect(await addMatches(db, [game("a"), game("c")], "16.23")).toBe(1);
    expect(await knownMatches(db, ["a", "z"])).toEqual(new Set(["a"]));
    const c = await loadCounts(db, "16.23");
    expect(c.matches).toBe(3);
    expect(c.picks.find((p) => p.championId === 1 && p.role === "TOP")).toEqual({ championId: 1, role: "TOP", games: 3, wins: 2 });
    expect(c.bans.get(7)).toBe(1);
    expect(await countedPatches(db)).toEqual([{ patch: "16.23", matches: 3 }]);
  });
});

describe("rank brackets", () => {
  it("sums games from the chosen rank up", async () => {
    const pg = new PGlite();
    const db: Db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
    await addMatches(db, [{ ...game("g1"), tier: "GOLD" }, { ...game("d1"), tier: "DIAMOND" }, { ...game("d2"), tier: "DIAMOND" }], "16.23");
    expect((await loadCounts(db, "16.23", "BRONZE")).matches).toBe(3);
    expect((await loadCounts(db, "16.23", "GOLD")).matches).toBe(3);
    expect((await loadCounts(db, "16.23", "EMERALD")).matches).toBe(2);
    expect((await loadCounts(db, "16.23", "CHALLENGER")).matches).toBe(0);
  });
});

describe("collecting", () => {
  it("reads league players, then their unseen games", async () => {
    const calls: string[] = [];
    const get = async <T,>(host: string, path: string): Promise<T | null> => {
      calls.push(`${host}${path}`);
      if (path.includes("/entries/")) return [{ puuid: "p1" }, { puuid: "p2" }] as T;
      if (path.includes("leagues/")) return { entries: [{ puuid: "p2" }, { puuid: "p3" }] } as T;
      if (path.includes("/ids")) return ["EUW1_1", "EUW1_2"] as T;
      const id = decodeURIComponent(path.split("/").pop()!);
      return game(id, { version: id === "EUW1_2" ? "16.22.1" : "16.23.1" }) as T;
    };
    const r = await collect({
      platform: "euw1",
      patch: "16.23",
      get,
      known: async () => new Set(["EUW1_1"]),
      deadline: Date.now() + 10_000,
      now: Date.now(),
      random: () => 0,
    });
    expect(r.players).toBe(3);
    expect(r.matches.map((m) => m.metadata.matchId)).toEqual(["EUW1_2"]);
    expect(r.skipped).toBe(1);
    expect(calls.filter((c) => c.startsWith("europe/lol/match/v5/matches/EUW1"))).toHaveLength(1);
    expect(calls.some((c) => c.startsWith("euw1/lol/league/v4/entries/RANKED_SOLO_5x5/IRON/I?page=1"))).toBe(true);
  });
});
