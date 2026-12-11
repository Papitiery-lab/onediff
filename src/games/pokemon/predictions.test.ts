import { describe, expect, it } from "vitest";
import { votingState } from "@/core/predictions/scoring";
import { buildPredMatches } from "./predictions";

const P = (round: number, table: number, winner: string | null, phase = 2) => ({ phase, round, table, player1: `a${table}`, player2: `b${table}`, winner, match: "", score: [0, 0] as [number, number] });
describe("Pokémon predictions", () => {
  const names = new Map([["a1", "Ana"], ["b1", "Ben"]]);
  const now = Date.parse("2026-12-06T12:00:00Z");
  it("opens top-cut matches only", () => {
    const m = buildPredMatches([P(1, 1, null, 1), P(1, 1, null)], names, "2026-12-06T08:00:00Z");
    expect(m).toHaveLength(1);
    expect(m[0].opponents).toEqual(["Ana", "Ben"]);
    expect(votingState(m[0], now)).toBe("open");
  });
  it("closes a round once one of its matches has a result, and settles with the winner", () => {
    const m = buildPredMatches([P(1, 1, "a1"), P(1, 2, null), P(2, 1, null)], names, "2026-12-06T08:00:00Z");
    expect(m[0].winner).toBe(1);
    expect(votingState(m[1], now)).toBe("closed");
    expect(votingState(m[2], now)).toBe("open");
  });
});
