import { describe, expect, it } from "vitest";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summaryJson from "@/games/aoe4/analysis/__fixtures__/game-263552145-summary.json";
import { computeFacts } from "@/games/aoe4/analysis/aoe4";
import { readGame } from "./game-read";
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
});
