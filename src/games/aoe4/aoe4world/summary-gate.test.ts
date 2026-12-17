import { beforeEach, describe, expect, it } from "vitest";
import { resetSummaryGate, SummaryBusy, throughSummaryGate, tripSummaryBreaker } from "./summary-gate";

beforeEach(() => resetSummaryGate());

describe("summary gate", () => {
  it("runs at most 4 requests at once and finishes the others after", async () => {
    let running = 0;
    let peak = 0;
    const task = async () => {
      running++;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 5));
      running--;
      return 1;
    };
    const out = await Promise.all(Array.from({ length: 12 }, () => throughSummaryGate(task)));
    expect(out).toHaveLength(12);
    expect(peak).toBe(4);
  });

  it("refuses at once when the queue is full", async () => {
    const hold = new Promise<void>(() => {});
    for (let i = 0; i < 4 + 24; i++) void throughSummaryGate(() => hold);
    await expect(throughSummaryGate(async () => 1)).rejects.toBeInstanceOf(SummaryBusy);
  });

  it("refuses during the pause after aoe4world failed", async () => {
    tripSummaryBreaker();
    await expect(throughSummaryGate(async () => 1)).rejects.toBeInstanceOf(SummaryBusy);
  });
});
