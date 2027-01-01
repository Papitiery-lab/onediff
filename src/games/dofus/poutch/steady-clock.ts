import { afterEach, beforeEach, vi } from "vitest";

/**
 * For the tests alone: the computer thinks for a set time, so what it finds depended on how busy the machine was. Here the time goes by a fixed amount
 * each time it looks at the clock: the same turn comes out every time, on any machine.
 */
export function steadyClock(step = 0.2) {
  // The amount of work is set, not the time it takes: a busy machine is slow, not wrong.
  vi.setConfig({ testTimeout: 30_000 });
  beforeEach(() => { let now = 0; vi.spyOn(performance, "now").mockImplementation(() => (now += step)); });
  afterEach(() => { vi.restoreAllMocks(); });
}
