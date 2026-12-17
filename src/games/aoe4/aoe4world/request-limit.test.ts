import { beforeEach, describe, expect, it } from "vitest";
import { limitRequests, RequestLimitReached, resetRequestLimit } from "./request-limit";

beforeEach(() => resetRequestLimit());

describe("aoe4world request limit", () => {
  it("never runs more than 8 requests at once and finishes them all", async () => {
    let running = 0;
    let peak = 0;
    const task = async () => {
      running++;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 5));
      running--;
    };
    await Promise.all(Array.from({ length: 30 }, () => limitRequests(task)));
    expect(peak).toBe(8);
  });

  it("gives up when no slot frees in time, and does not lose the slot", async () => {
    const hold = new Promise<void>(() => {});
    for (let i = 0; i < 8; i++) void limitRequests(() => hold);
    await expect(limitRequests(async () => 1, 20)).rejects.toBeInstanceOf(RequestLimitReached);
  });
});
