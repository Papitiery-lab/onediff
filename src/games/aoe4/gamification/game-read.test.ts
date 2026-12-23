import { describe, expect, it } from "vitest";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summaryJson from "@/games/aoe4/analysis/__fixtures__/game-263552145-summary.json";
import { computeFacts } from "@/games/aoe4/analysis/aoe4";
import { isFinal, isSettled, readGame } from "./game-read";
import { habitGame } from "./habits";

const summary = summaryJson as unknown as GameSummary;
const account = Number(summary.players[0].profileId);
const game = (rating?: number) =>
  ({ account, game: { game_id: 263552145, started_at: "2026-12-01T20:00:00.000Z" }, me: rating ? { rating } : {} }) as unknown as AccountGame;

describe("readGame", () => {
  it("keeps the review facts, the habit measures and the style of one game", () => {
    const read = readGame(summary, game(1200), {})!;
    expect(read.facts).toMatchObject(JSON.parse(JSON.stringify(computeFacts(summary.players[0]))));
    expect(read.facts.rank?.bracket).toBeTruthy();
    expect(read.facts.extra).toBeDefined();
    expect(read.habit).toEqual(habitGame(summary, account, { gameId: 263552145, account, at: "2026-12-01T20:00:00.000Z" }, {}));
    expect(typeof read.setup).toBe("boolean");
    // What is stored is what is read back: plain JSON, small.
    const json = JSON.stringify(read);
    expect(JSON.parse(json)).toEqual(JSON.parse(JSON.stringify(read)));
    expect(json.length).toBeLessThan(6000);
  });

  it("has no rank marks without a rating, and nothing for a player who is not in the game", () => {
    expect(readGame(summary, game(), {})!.facts.rank).toBeUndefined();
    expect(readGame(summary, { ...game(1200), account: 1 } as AccountGame, {})).toBeNull();
  });

describe("isFinal", () => {
  const done = (over: Record<string, unknown> = {}, me: Record<string, unknown> = {}) =>
    ({ account, game: { game_id: 263552145, started_at: "2026-12-01T20:00:00.000Z", duration: 2928, kind: "rm_2v2", ...over }, me: { result: "win", rating: 1200, ...me } }) as unknown as AccountGame;

  it("accepts a finished ranked game with its rating", () => expect(isFinal(summary, done())).toBe(true));

  it("refuses a game still running, without result or without length", () => {
    expect(isFinal(summary, done({}, { result: null }))).toBe(false);
    expect(isFinal(summary, done({ duration: 0 }))).toBe(false);
    expect(isFinal({ ...summary, duration: 0 }, done())).toBe(false);
    expect(isFinal({ ...summary, players: summary.players.map((p) => ({ ...p, result: undefined as never })) }, done())).toBe(false);
    expect(isFinal(summary, { ...done(), account: 1 } as AccountGame)).toBe(false);
  });

  it("waits for the rating of a ranked game, not of a quick match", () => {
    expect(isFinal(summary, done({}, { rating: null, mmr: null }))).toBe(false);
    expect(isFinal(summary, done({}, { rating: null, mmr: 1100 }))).toBe(true);
    expect(isFinal(summary, done({ kind: "qm_2v2" }, { rating: null, mmr: null }))).toBe(true);
  });
});
});

describe("isSettled", () => {
  const at = (started: string, duration: number | null) => ({ account, game: { game_id: 1, started_at: started, duration }, me: {} }) as unknown as AccountGame;
  const now = Date.parse("2026-12-23T12:00:00.000Z");
  it("waits a day after the end of the game", () => {
    expect(isSettled(at("2026-12-23T10:00:00.000Z", 1200), now)).toBe(false);
    expect(isSettled(at("2026-12-22T11:50:00.000Z", 1200), now)).toBe(false);
    expect(isSettled(at("2026-12-22T11:30:00.000Z", 1200), now)).toBe(true);
  });
  it("settles a game never closed, a day after its start", () => {
    expect(isSettled(at("2026-12-23T11:00:00.000Z", null), now)).toBe(false);
    expect(isSettled(at("2026-12-20T11:00:00.000Z", null), now)).toBe(true);
  });
});
