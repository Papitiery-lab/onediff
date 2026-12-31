import { describe, expect, it } from "vitest";
import { roundTotals } from "./rounds";

const r = (min: number, avg: number, max: number) => ({ min, avg, max });

describe("the damage of each turn", () => {
  it("adds up hits and pushback, turn by turn, oldest first", () => {
    expect(roundTotals([{ turn: 2, range: r(10, 15, 20), push: 5 }, { turn: 1, range: r(1, 2, 3), push: 0 }, { turn: 2, range: null, push: 7 }], 2))
      .toEqual([{ turn: 1, min: 1, avg: 2, max: 3 }, { turn: 2, min: 22, avg: 27, max: 32 }]);
  });
  it("keeps a turn without damage, up to the current one", () => {
    expect(roundTotals([{ turn: 1, range: r(5, 5, 5), push: 0 }], 3).map((x) => x.avg)).toEqual([5, 0, 0]);
  });
  it("shows only the last turns of a long fight", () => {
    const l = roundTotals([], 9, 4);
    expect(l.map((x) => x.turn)).toEqual([6, 7, 8, 9]);
  });
});
