import { describe, expect, it } from "vitest";
import { nextHeapWatch, type HeapWatch } from "./heap-watch";

const run = (ratios: number[]) => {
  let s: HeapWatch = { high: 0, stuck: 0 };
  return ratios.map((r) => {
    const n = nextHeapWatch(s, r);
    s = n.state;
    return n.exit;
  });
};

describe("heap watchdog", () => {
  it("leaves a healthy heap alone", () => {
    expect(run([0.3, 0.5, 0.79, 0.3])).toEqual([false, false, false, false]);
  });
  it("exits after 3 readings above 85 %", () => {
    expect(run([0.9, 0.9, 0.9])).toEqual([false, false, true]);
  });
  it("exits when the site stays refused (80-85 %) for 4 readings", () => {
    expect(run([0.82, 0.82, 0.82, 0.82])).toEqual([false, false, false, true]);
  });
  it("a reading back under 80 % resets the count", () => {
    expect(run([0.82, 0.82, 0.82, 0.5, 0.82, 0.82, 0.82])).toEqual([false, false, false, false, false, false, false]);
  });
});
