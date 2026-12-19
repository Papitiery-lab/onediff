import { describe, expect, it } from "vitest";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import type { GameFacts } from "@/games/aoe4/analysis/aoe4";
import { lengthBucket, twentyReport } from "./twenty-report";

const game = (id: number, result: "win" | "loss", civ: string, duration: number) =>
  ({ account: 1, game: { game_id: id, duration }, me: { result, civilization: civ } }) as unknown as AccountGame;
const facts = (feudalAt: number, vLost: number, rating: number) => ({ feudalAt, averageBank: 500, extra: { vLost, rating } }) as unknown as GameFacts;

describe("twenty-game report", () => {
  it("buckets game lengths", () => {
    expect(lengthBucket(19 * 60)).toBe("short");
    expect(lengthBucket(30 * 60)).toBe("mid");
    expect(lengthBucket(40 * 60)).toBe("long");
  });

  it("finds what the wins have, and where they come from", () => {
    const games = [
      ...[1, 2, 3, 4].map((i) => game(i, "win", "jeanne_darc", 15 * 60)),
      ...[5, 6, 7].map((i) => game(i, "loss", "jeanne_darc", 40 * 60)),
      game(8, "loss", "jin_dynasty", 25 * 60),
    ];
    const f = new Map<number, GameFacts>([
      ...[1, 2, 3, 4].map((i) => [i, facts(290, 5, 70)] as const),
      ...[5, 6, 7, 8].map((i) => [i, facts(300, 20, 45)] as const),
    ]);
    const r = twentyReport(games, f);
    expect(r).toMatchObject({ games: 8, wins: 4, losses: 4 });
    // Villagers lost differ a lot; Feudal by 10 s only (under 10 %), bank not at all.
    expect(r.habits.map((h) => h.key)).toEqual(["vLost"]);
    expect(r.habits[0]).toMatchObject({ wins: 5, losses: 20 });
    expect(r.civs[0].civ).toBe("jeanne_darc");
    expect(r.civs[0].byLength.short).toEqual({ wins: 4, losses: 0 });
    expect(r.civs[0].byLength.long).toEqual({ wins: 0, losses: 3 });
    expect(r.rating.recent).toBe(58);
  });
});
