import { describe, expect, it } from "vitest";
import { FORMATS, daysLeft, isCurrentRegulationName } from "./regulation";

describe("regulation", () => {
  it("names the Showdown formats", () => {
    expect(FORMATS.double).toBe("gen9championsvgc2026regmd");
    expect(FORMATS.solo).toBe("gen9championsbssregmd");
  });
  it("recognises the regulation in a tournament name", () => {
    expect(isCurrentRegulationName("Weekly Reg M-D #4")).toBe(true);
    expect(isCurrentRegulationName("MD Open")).toBe(true);
    expect(isCurrentRegulationName("Reg M-C Cup")).toBe(false);
    expect(isCurrentRegulationName("Gold Open")).toBe(false);
  });
  it("counts the days left", () => {
    expect(daysLeft(new Date("2027-03-02T12:00:00Z"))).toBe(2);
    expect(daysLeft(new Date("2027-03-05T12:00:00Z"))).toBeLessThan(0);
  });
});
