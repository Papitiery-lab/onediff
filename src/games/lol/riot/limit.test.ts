import { afterEach, describe, expect, it, vi } from "vitest";
import { riot, RiotError } from "./client";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Riot limit (429)", () => {
  it("waits for a short Retry-After once, then answers", async () => {
    vi.stubEnv("RIOT_API_KEY", "RGAPI-test");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 429, headers: { "retry-after": "1" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: 1 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await riot("euw1", "/x")).toEqual({ ok: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("reports a long wait to the visitor and gives null for a player not in game (404)", async () => {
    vi.stubEnv("RIOT_API_KEY", "RGAPI-test");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("", { status: 429, headers: { "retry-after": "60" } })));
    await expect(riot("euw1", "/x")).rejects.toBeInstanceOf(RiotError);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("", { status: 404 })));
    expect(await riot("euw1", "/lol/spectator/v5/active-games/by-summoner/p")).toBeNull();
  });
});
