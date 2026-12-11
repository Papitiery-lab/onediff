import { describe, expect, it } from "vitest";
import { parseTime, plainText, stepAt, timerSteps, type TimerStep } from "./build-timer";

const S = (at: number | null): TimerStep => ({ at, text: "x", food: "", wood: "", gold: "", stone: "", age: 1 });

describe("build timer", () => {
  it("reads times", () => {
    expect(parseTime("1:30")).toBe(90);
    expect(parseTime("0:05")).toBe(5);
    expect(parseTime("3")).toBe(180);
    expect(parseTime("")).toBeNull();
    expect(parseTime("abc")).toBeNull();
  });
  it("turns a step into plain speech", () => {
    expect(plainText('Build <img src="/assets/units/villager.png" title="Villager"> on <b>sheep</b><br>then wood')).toBe("Build Villager on sheep. then wood");
  });
  it("flattens sections and drops empty steps", () => {
    const steps = timerSteps({
      steps: [
        { type: "age", age: 1, steps: [{ time: "0:10", description: "Train villagers", food: "6" }, { description: "" }] },
        { type: "ageUp", age: 1, steps: [{ time: "4:00", description: "Click up" }] },
      ],
    });
    expect(steps.map((s) => [s.at, s.text])).toEqual([[10, "Train villagers"], [240, "Click up"]]);
    expect(steps[0].food).toBe("6");
  });
  it("follows the clock and never goes back", () => {
    const steps = [S(0), S(30), S(null), S(90), S(120)];
    expect(stepAt(steps, 0, 0)).toBe(0);
    expect(stepAt(steps, 45, 0)).toBe(1);
    expect(stepAt(steps, 95, 1)).toBe(3);
    expect(stepAt(steps, 10, 3)).toBe(3);
    expect(stepAt(steps, 500, 0)).toBe(4);
  });
});
