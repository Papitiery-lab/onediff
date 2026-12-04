import { describe, expect, it } from "vitest";
import { toEntry } from "./catalog";
import spearman from "./__fixtures__/unit-spearman.json";

describe("toEntry", () => {
  it("builds one stage per age with the stats of that age", () => {
    const e = toEntry(spearman as never);
    expect(e.name).toBe("Spearman");
    expect(e.stages.map((s) => s.age)).toEqual([1, 2, 3, 4]);
    expect(e.stages[0].hitpoints).toBeGreaterThan(0);
    expect(e.stages[3].hitpoints!).toBeGreaterThan(e.stages[0].hitpoints!);
    expect(e.stages.every((s) => s.weapons.length > 0)).toBe(true);
  });
});
