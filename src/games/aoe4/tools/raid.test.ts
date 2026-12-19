import { describe, expect, it } from "vitest";
import { raidValue } from "./raid";

describe("raid value", () => {
  it("adds the villagers killed and the work lost, against the units lost", () => {
    // 5 villagers: 5 × (50 + 35 s × 40/60) ≈ 367; 10 villagers idle 30 s: 200.
    const r = raidValue({ killed: 5, idleVillagers: 10, idleSeconds: 30, lostValue: 240 });
    expect(r.killedValue).toBe(367);
    expect(r.idleValue).toBe(200);
    expect(r.damage).toBe(567);
    expect(r.verdict).toBe("worth");
  });
  it("calls a raid that loses its units for nothing costly", () => {
    expect(raidValue({ killed: 1, idleVillagers: 0, idleSeconds: 0, lostValue: 480 }).verdict).toBe("costly");
    expect(raidValue({ killed: 3, idleVillagers: 0, idleSeconds: 0, lostValue: 220 }).verdict).toBe("even");
  });
});
