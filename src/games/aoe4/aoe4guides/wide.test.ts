import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { BuildOrder } from "./types";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));

const remote = [{ id: "r1", civ: "ENG", score: 1, steps: [] }] as unknown as BuildOrder[];
const answer = (ok: boolean) => ({ ok, status: ok ? 200 : 429, json: async () => remote }) as unknown as Response;
let now = 0;
let list: () => Promise<BuildOrder[]>;
const fetched = vi.fn();
const timers = vi.spyOn(globalThis, "setTimeout");

beforeEach(async () => {
  now = 1000;
  vi.resetModules();
  vi.stubGlobal("fetch", fetched);
  vi.spyOn(performance, "now").mockImplementation(() => now);
  fetched.mockReset();
  list = (await import("./client")).listBuildsWide;
  timers.mockClear();
});
afterEach(() => vi.unstubAllGlobals());

it("does not ask aoe4guides again at every visit when it refuses to answer", async () => {
  fetched.mockResolvedValue(answer(false));
  const first = await list();
  expect(first.every((b) => b.local)).toBe(true);
  for (let i = 0; i < 20; i++) await list();
  expect(fetched).toHaveBeenCalledTimes(3);
  // The refusal is forgotten after two minutes.
  now += 2 * 60_000;
  fetched.mockResolvedValue(answer(true));
  expect((await list()).some((b) => b.id === "r1")).toBe(true);
  expect(fetched).toHaveBeenCalledTimes(6);
});

it("keeps a good answer for 15 minutes", async () => {
  fetched.mockResolvedValue(answer(true));
  await list();
  now += 14 * 60_000;
  await list();
  expect(fetched).toHaveBeenCalledTimes(3);
  now += 60_000;
  await list();
  expect(fetched).toHaveBeenCalledTimes(6);
});

it("loads once for visits arriving together, and keeps the last good list when aoe4guides refuses later", async () => {
  fetched.mockResolvedValue(answer(true));
  await Promise.all([list(), list(), list()]);
  expect(fetched).toHaveBeenCalledTimes(3);
  now += 15 * 60_000;
  fetched.mockResolvedValue(answer(false));
  expect((await list()).some((b) => b.id === "r1")).toBe(true);
});

it("leaves no timer behind: a timer holds the whole visit that created it in memory", async () => {
  fetched.mockResolvedValue(answer(false));
  await list();
  expect(timers.mock.calls.filter(([, ms]) => (ms ?? 0) >= 60_000)).toHaveLength(0);
});

it("asks again at the next visit when the load was only cut short", async () => {
  fetched.mockRejectedValue(new Error("aborted"));
  expect((await list()).every((b) => b.local)).toBe(true);
  fetched.mockResolvedValue(answer(true));
  expect((await list()).some((b) => b.id === "r1")).toBe(true);
});
