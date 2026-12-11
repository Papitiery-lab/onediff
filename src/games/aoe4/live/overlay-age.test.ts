import { describe, expect, it } from "vitest";
import { ageAt } from "./live";

describe("ageAt", () => {
  it("follows the usual pace of a game", () => {
    expect(ageAt(0, 3)).toBe(0);
    expect(ageAt(599, 3)).toBe(0);
    expect(ageAt(600, 3)).toBe(1);
    expect(ageAt(1080, 3)).toBe(2);
    expect(ageAt(5000, 3)).toBe(2);
  });
  it("never goes past the ages the plan has", () => {
    expect(ageAt(5000, 2)).toBe(1);
    expect(ageAt(5000, 0)).toBe(0);
  });
});
