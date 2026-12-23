import { describe, expect, it } from "vitest";
import { regionOf } from "./region";

describe("regionOf", () => {
  it("finds the host of a league", () => {
    expect(regionOf("Prime League 2nd Division Spring", "fr")).toBe("Allemagne");
    expect(regionOf("LCK Cup 2026", "en")).toBe("South Korea");
    expect(regionOf("Some unknown cup", "fr")).toBeNull();
  });
});
