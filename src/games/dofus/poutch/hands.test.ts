import { describe, expect, it } from "vitest";
import { atHand, plays } from "./setup";

const order = [2, 1, 0, 3];
describe("who the visitor plays", () => {
  it("is their character alone, or their whole side", () => {
    expect([0, 1, 2, 3].filter((s) => plays({}, s))).toEqual([0]);
    expect([0, 1, 2, 3, 4, 5].filter((s) => plays({ whole: true }, s))).toEqual([0, 2, 4]);
  });
  it("shows the spells of who plays, else of their next one", () => {
    const at = (playing: number, whole = true, out: number[] = []) => atHand({ whole }, { order, playing, out });
    expect([2, 1, 0, 3].map((p) => at(p))).toEqual([2, 0, 0, 2]);
    expect([2, 1, 0, 3].map((p) => at(p, false))).toEqual([0, 0, 0, 0]);
    expect(at(3, true, [2])).toBe(0);
    expect(at(1, true, [0])).toBe(2);
    expect(at(1, true, [0, 2])).toBe(0);
  });
});
