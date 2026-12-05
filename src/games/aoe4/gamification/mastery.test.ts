import { describe, expect, it } from "vitest";
import { masteries, masteryName, nextStepLine, sumCounts } from "./mastery";

describe("civ mastery", () => {
  it("sums own accounts and sorts by games", () => {
    const counts = sumCounts([
      new Map([["french", 100], ["jin_dynasty", 21]]),
      new Map([["jin_dynasty", 20], ["malians", 0]]),
    ]);
    const list = masteries(counts);
    expect(list.map((m) => [m.civilization, m.count])).toEqual([["french", 100], ["jin_dynasty", 41]]);
    expect(masteryName(list[0])).toBe("Platine");
    expect(masteryName(list[1])).toBe("Argent");
    expect(nextStepLine(list[1])).toBe("Encore 9 parties pour l'Or");
    expect(nextStepLine(list[0], "en")).toBe("150 more games to Diamond");
  });
  it("speaks of the next step before bronze", () => {
    const [m] = masteries(new Map([["rus", 9]]));
    expect(masteryName(m)).toBeNull();
    expect(nextStepLine(m)).toBe("Encore 1 partie pour le Bronze");
  });
});
