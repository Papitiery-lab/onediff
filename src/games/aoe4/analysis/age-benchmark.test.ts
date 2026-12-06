import { describe, expect, it } from "vitest";
import { compareAges, rankGroup } from "./age-benchmark";

describe("rankGroup", () => {
  it("follows aoe4world's rating ranges", () => {
    expect(rankGroup(null)).toBeNull();
    expect(rankGroup(450)).toBe("bronze");
    expect(rankGroup(699)).toBe("silver");
    expect(rankGroup(700)).toBe("gold");
    expect(rankGroup(999)).toBe("gold");
    expect(rankGroup(1250)).toBe("diamond");
    expect(rankGroup(1700)).toBe("conqueror");
  });
});

describe("compareAges", () => {
  const ref = { civ: "english", games: 5000, feudal: 300.6, castle: 866.5, imperial: null };
  it("compares each age both reached, negative when earlier", () => {
    expect(compareAges({ feudalAt: 290, castleAt: 900, imperialAt: 1500 }, ref)).toEqual([
      { age: "feudal", label: "Féodal", mine: 290, average: 301, diff: -11 },
      { age: "castle", label: "Château", mine: 900, average: 867, diff: 34 },
    ]);
  });
  it("says nothing on a thin sample or a missing civ", () => {
    expect(compareAges({ feudalAt: 290, castleAt: null, imperialAt: null }, { ...ref, games: 50 })).toEqual([]);
    expect(compareAges({ feudalAt: 290, castleAt: null, imperialAt: null }, undefined)).toEqual([]);
  });
});
