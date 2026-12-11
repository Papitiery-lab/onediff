import { expect, it } from "vitest";
import { topPercent } from "./rank-percent";

it("gives a decreasing share as the rank goes up", () => {
  expect(topPercent("EMERALD", "III")).toBe(11.5);
  expect(topPercent("GOLD", "I")!).toBeLessThan(topPercent("GOLD", "IV")!);
  expect(topPercent("CHALLENGER", "I")).toBe(0.03);
  expect(topPercent("UNKNOWN", "I")).toBeNull();
});
