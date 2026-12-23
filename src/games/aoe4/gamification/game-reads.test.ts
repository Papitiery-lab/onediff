import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { migrate, type Db } from "@/core/db";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summaryJson from "@/games/aoe4/analysis/__fixtures__/game-263552145-summary.json";

const summary = summaryJson as unknown as GameSummary;
const account = Number(summary.players[0].profileId);
const state = { db: null as Db | null, answers: new Map<number, GameSummary | "missing" | "busy">(), asked: [] as number[] };

vi.mock("@/core/db", async (orig) => ({ ...(await orig<typeof import("@/core/db")>()), getDb: async () => state.db }));
vi.mock("@/games/aoe4/aoe4world/client", () => ({
  summaryState: async (_p: number, gameId: number) => {
    state.asked.push(gameId);
    return state.answers.get(gameId) ?? "missing";
  },
}));
vi.mock("@/games/aoe4/data/counters", async (orig) => ({ ...(await orig<typeof import("@/games/aoe4/data/counters")>()), getUnits: async () => [], getUnitCosts: async () => [] }));

const { gameReads } = await import("./game-reads");

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
const game = (id: number, started: string, extra: { duration?: number | null; rating?: number | null; result?: string } = {}) =>
  ({
    account,
    game: { game_id: id, started_at: started, duration: extra.duration === undefined ? 1500 : extra.duration, kind: "rm_1v1" },
    me: { rating: extra.rating === undefined ? 1200 : extra.rating, result: extra.result ?? "win" },
  }) as unknown as AccountGame;

beforeEach(async () => {
  const pg = new PGlite();
  state.db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(state.db);
  state.answers.clear();
  state.asked = [];
});

describe("gameReads", () => {
  it("asks aoe4world once for a finished game, then reads it from the database", async () => {
    state.answers.set(1, summary);
    const g = [game(1, daysAgo(3))];
    expect((await gameReads(g, 15000)).reads.has(1)).toBe(true);
    expect(await gameReads(g, 15000)).toMatchObject({ complete: true });
    expect(state.asked).toEqual([1]);
  });

  it("stops asking for an old game aoe4world has no summary of, and does not call the list incomplete for it", async () => {
    const g = [game(2, daysAgo(10))];
    expect(await gameReads(g, 15000)).toMatchObject({ complete: false });
    const again = await gameReads(g);
    expect(again.reads.size).toBe(0);
    expect(again.complete).toBe(true);
    expect(state.asked).toEqual([2]);
  });

  it("keeps a recent game without summary out of the database, without asking at each visit", async () => {
    const g = [game(3, daysAgo(0.01), { duration: null })];
    expect(await gameReads(g, 15000)).toMatchObject({ complete: false });
    expect(await gameReads(g, 15000)).toMatchObject({ complete: false });
    expect(state.asked).toEqual([3]);
    expect(await state.db!.query(`SELECT 1 FROM aoe4_game_reads WHERE game_id = 3`)).toHaveLength(0);
  });

  it("does not store a game just finished whose rating is not out, but stores it once a day has passed", async () => {
    state.answers.set(4, summary);
    state.answers.set(5, summary);
    await gameReads([game(4, daysAgo(0.05), { rating: null })], 15000);
    expect(await state.db!.query(`SELECT 1 FROM aoe4_game_reads WHERE game_id = 4`)).toHaveLength(0);
    await gameReads([game(5, daysAgo(4), { rating: null })], 15000);
    expect(await state.db!.query(`SELECT 1 FROM aoe4_game_reads WHERE game_id = 5`)).toHaveLength(1);
    // The recent one is served from memory meanwhile: one request in all.
    expect((await gameReads([game(4, daysAgo(0.05), { rating: null })], 15000)).reads.has(4)).toBe(true);
    expect(state.asked.filter((x) => x === 4)).toHaveLength(1);
  });

  it("never stores anything while aoe4world is busy", async () => {
    state.answers.set(6, "busy");
    expect(await gameReads([game(6, daysAgo(10))], 15000)).toMatchObject({ complete: false });
    expect(await state.db!.query(`SELECT 1 FROM aoe4_game_reads WHERE game_id = 6`)).toHaveLength(0);
  });
});
