import { describe, expect, it } from "vitest";
import type { Pairing } from "./client";
import { topCut } from "./top-cut";

const p = (match: string, a: string, b: string, winner: string | null, score: [number, number], phase = 2): Pairing => ({ phase, round: 8, table: 0, player1: a, player2: b, winner, match, score });

describe("topCut", () => {
  it("groups the top cut by round, biggest first, with names and winner side", () => {
    const rounds = topCut(
      [p("T2-1", "a", "c", "c", [0, 2]), p("T4-2", "c", "d", "c", [2, 1]), p("T4-1", "a", "b", "a", [2, 0]), p("", "x", "y", "x", [1, 0], 1), p("T4-3", "e", "f", null, [0, 0])],
      new Map([["a", "Alice"], ["c", "Carl"]]),
    );
    expect(rounds.map((r) => r.size)).toEqual([4, 2]);
    expect(rounds[0].matches.map((m) => m.names[0])).toEqual(["Alice", "Carl", "e"]);
    expect(rounds[0].matches[0].winner).toBe(1);
    expect(rounds[0].matches[2].winner).toBe(0);
    expect(rounds[1].matches[0].winner).toBe(2);
    expect(rounds[1].matches[0].score).toEqual([0, 2]);
  });
});
