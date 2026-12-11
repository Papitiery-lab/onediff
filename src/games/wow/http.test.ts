import { afterEach, describe, expect, it, vi } from "vitest";
import { poolOf, retryDelay, wfetch } from "./http";

afterEach(() => vi.unstubAllGlobals());

describe("poolOf", () => {
  it("groups the upstreams", () => {
    expect(poolOf("https://eu.api.blizzard.com/data/wow/item/1")).toBe("blizzard");
    expect(poolOf("https://oauth.battle.net/token")).toBe("blizzard");
    expect(poolOf("https://raider.io/api/v1/x")).toBe("raiderio");
    expect(poolOf("https://www.warcraftlogs.com/api/v2/client")).toBe("wcl");
    expect(poolOf("https://example.com")).toBe("other");
  });
});

describe("retryDelay", () => {
  it("respects Retry-After, capped, else backs off", () => {
    expect(retryDelay(0, "1")).toBeGreaterThanOrEqual(1000);
    expect(retryDelay(0, "60")).toBeLessThan(2700);
    expect(retryDelay(1, null)).toBeGreaterThanOrEqual(500);
  });
});

describe("wfetch", () => {
  it("tries again after a 429 and returns the good answer", async () => {
    const f = vi.fn().mockResolvedValueOnce(new Response("", { status: 429, headers: { "retry-after": "0" } })).mockResolvedValueOnce(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", f);
    const r = await wfetch("https://eu.api.blizzard.com/x");
    expect(r.status).toBe(200);
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("gives the refusal back after the last try", async () => {
    const f = vi.fn().mockImplementation(async () => new Response("", { status: 429, headers: { "retry-after": "0" } }));
    vi.stubGlobal("fetch", f);
    const r = await wfetch("https://eu.api.blizzard.com/x", {}, { retries: 1 });
    expect(r.status).toBe(429);
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("never has more than the pool's calls in flight", async () => {
    let now = 0;
    let peak = 0;
    vi.stubGlobal("fetch", async () => {
      now++;
      peak = Math.max(peak, now);
      await new Promise((r) => setTimeout(r, 5));
      now--;
      return new Response("ok");
    });
    await Promise.all(Array.from({ length: 60 }, () => wfetch("https://eu.api.blizzard.com/x")));
    expect(peak).toBeLessThanOrEqual(10);
  });
  it("does not retry a 404", async () => {
    const f = vi.fn().mockResolvedValue(new Response("", { status: 404 }));
    vi.stubGlobal("fetch", f);
    expect((await wfetch("https://raider.io/x")).status).toBe(404);
    expect(f).toHaveBeenCalledTimes(1);
  });
});
