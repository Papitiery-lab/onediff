import { afterEach, describe, expect, it, vi } from "vitest";
import { collect, riotGet, RiotLimited } from "./collect";

afterEach(() => vi.unstubAllGlobals());

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
const limited = (s: number) => new Response("", { status: 429, headers: { "Retry-After": String(s) } });

describe("riotGet with a personal key", () => {
  it("spaces the calls to one host", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ok({})));
    const waits: number[] = [];
    const get = riotGet("RGAPI-x", { spacingMs: 1000, sleep: async (ms) => void waits.push(ms) });
    await Promise.all([get("europe", "/a"), get("europe", "/b"), get("europe", "/c")]);
    expect(waits.length).toBe(2);
    expect(waits[1]).toBeGreaterThan(waits[0]);
  });
  it("waits for a short Retry-After and tries again", async () => {
    const f = vi.fn().mockResolvedValueOnce(limited(2)).mockResolvedValueOnce(ok({ done: true }));
    vi.stubGlobal("fetch", f);
    const get = riotGet("RGAPI-x", { spacingMs: 0, sleep: async () => undefined });
    expect(await get("europe", "/a")).toEqual({ done: true });
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("gives up with RiotLimited when the wait is too long", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => limited(110)));
    const get = riotGet("RGAPI-x", { spacingMs: 0, maxWaitMs: 30_000, sleep: async () => undefined });
    await expect(get("europe", "/a")).rejects.toBeInstanceOf(RiotLimited);
  });
});

describe("collect when Riot limits the key", () => {
  it("stops cleanly and returns what it already has", async () => {
    let matchCalls = 0;
    const get = async <T,>(_h: string, path: string): Promise<T | null> => {
      if (path.includes("/entries/")) return [{ puuid: "p1" }] as T;
      if (path.includes("leagues/")) return { entries: [] } as T;
      if (path.includes("/ids")) return ["EUW1_1", "EUW1_2", "EUW1_3"] as T;
      if (++matchCalls > 1) throw new RiotLimited(100);
      return { metadata: { matchId: "EUW1_1" }, info: { queueId: 420, gameVersion: "16.23.1", gameDuration: 1800, participants: [] } } as T;
    };
    const r = await collect({ platform: "euw1", patch: "16.23", get, known: async () => new Set(), deadline: Date.now() + 10_000, now: Date.now(), random: () => 0 });
    expect(r.limited).toBe(true);
    expect(r.matches.length).toBe(1);
  });
});
