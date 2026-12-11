import { describe, expect, it } from "vitest";
import { pvpTier } from "./pvp-tier";

describe("pvpTier", () => {
  it("steps at 1400, 1600, 1800, 2100 and 2400", () => {
    expect([0, 1399, 1400, 1599, 1600, 1799, 1800, 2099, 2100, 2399, 2400, 3500].map(pvpTier)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });
});
