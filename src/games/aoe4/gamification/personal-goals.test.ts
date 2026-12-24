import { describe, expect, it } from "vitest";
import { goalProgress, parseSince, parseTarget, type PersonalGoal } from "./personal-goals";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";

const game = (id: number, at: string, civ: string, result: "win" | "loss"): AccountGame =>
  ({ game: { game_id: id, started_at: at }, account: 1, me: { civilization: civ, result } }) as unknown as AccountGame;

const goal: PersonalGoal = { id: "g", civ: "jeanne_darc", target: 3, since: "2026-12-14T00:00:00.000Z", mode: "all", role: "work" };

describe("goalProgress", () => {
  it("counts the civ's games since the start, every mode, and stops at the target", () => {
    const games = [
      game(6, "2026-12-18T10:00:00Z", "jeanne_darc", "win"),
      game(5, "2026-12-17T10:00:00Z", "jeanne_darc", "loss"),
      game(4, "2026-12-16T10:00:00Z", "french", "win"),
      game(3, "2026-12-15T10:00:00Z", "jeanne_darc", "win"),
      game(2, "2026-12-14T10:00:00Z", "jeanne_darc", "win"),
      game(1, "2026-12-13T10:00:00Z", "jeanne_darc", "win"),
    ];
    const lost = new Map<number, number | null>([[2, 4], [3, 10], [5, 1], [6, 30]]);
    const p = goalProgress(goal, games, lost);
    // The first 3 games after the start count (2, 3, 5); game 6 comes after the goal is reached, game 1 before it starts.
    expect(p.games.map((g) => g.gameId)).toEqual([5, 3, 2]);
    expect(p.done).toBe(true);
    expect(p.wins).toBe(2);
    expect(p.villagersLost).toBe(5);
    expect(p.lostSeries).toEqual([4, 10, 1]);
  });

  it("gives no average under 3 read games", () => {
    const p = goalProgress(goal, [game(2, "2026-12-14T10:00:00Z", "jeanne_darc", "win")], new Map([[2, 4]]));
    expect(p.count).toBe(1);
    expect(p.done).toBe(false);
    expect(p.villagersLost).toBeNull();
  });
});

describe("form fields", () => {
  it("reads a target from 1 to 1000", () => {
    expect(parseTarget("50")).toBe(50);
    expect(parseTarget("0")).toBeNull();
    expect(parseTarget("2.5")).toBeNull();
    expect(parseTarget("1001")).toBeNull();
  });
  it("reads a start date as midnight in Paris, within a year and not in the future", () => {
    const now = new Date("2026-12-14T18:00:00Z");
    expect(parseSince("2026-12-14", now)).toBe("2026-12-13T23:00:00.000Z");
    expect(parseSince("2027-02-01", now)).toBeNull();
    expect(parseSince("2025-01-01", now)).toBeNull();
    expect(parseSince("14/12/2026", now)).toBeNull();
  });
});
