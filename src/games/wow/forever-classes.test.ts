import { describe, expect, it } from "vitest";
import { FOREVER_CLASSES, foreverIconSpec, foreverSpecName, foreverSpecs, wclSpecName } from "./forever-classes";

describe("forever classes", () => {
  it("has the nine Classic classes and three trees each", () => {
    expect(FOREVER_CLASSES).toHaveLength(9);
    for (const c of FOREVER_CLASSES) expect(foreverSpecs(c)).toHaveLength(3);
    expect(FOREVER_CLASSES).not.toContain("Death Knight");
    expect(FOREVER_CLASSES).not.toContain("Evoker");
  });
  it("uses the Classic names", () => {
    expect(foreverSpecs("Rogue")).toContain("Combat");
    expect(foreverSpecs("Rogue")).not.toContain("Outlaw");
    expect(foreverSpecs("Druid")).not.toContain("Guardian");
  });
  it("maps retail names and Warcraft Logs spelling", () => {
    expect(foreverSpecName("Outlaw")).toBe("Combat");
    expect(foreverSpecName("Guardian")).toBe("Feral");
    expect(foreverIconSpec("Combat")).toBe("Outlaw");
    expect(wclSpecName("Beast Mastery")).toBe("BeastMastery");
  });
});
