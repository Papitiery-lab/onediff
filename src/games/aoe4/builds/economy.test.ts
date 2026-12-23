import { describe, expect, it } from "vitest";
import { economyPoints } from "./economy";

const step = (time: string, food = "", wood = "", gold = "") => ({ time, food, wood, gold });

describe("the economy curve of a build", () => {
  it("keeps timed steps that count villagers, in time order", () => {
    const pts = economyPoints({ steps: [
      { type: "age", age: 1, steps: [step("0:00", "6"), step("", "8"), step("2:00", "8", "2"), step("1:00", "7")] },
      { type: "age", age: 2, steps: [step("4:30", "10", "8", "4+"), step("5:00")] },
    ] });
    expect(pts.map((p) => p.t)).toEqual([0, 60, 120, 270]);
    expect(pts[3]).toEqual({ t: 270, food: 10, wood: 8, gold: 4, stone: 0 });
  });
  it("draws nothing from too few steps", () => {
    expect(economyPoints({ steps: [{ type: "age", age: 1, steps: [step("0:00", "6"), step("1:00", "7")] }] })).toEqual([]);
  });
});
