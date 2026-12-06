import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
const { getGameSummaryFromAnyPlayer } = await import("./client");

const GAME = { game_id: 9, teams: [[{ profile_id: 1, name: "A" }], [{ profile_id: 2, name: "B" }]] };

/** Fakes aoe4world: a summary through a public history, 404 through a closed one. */
function fakeAoe4world(publicIds: number[]) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push(url);
    expect((init.headers as Record<string, string>)["User-Agent"]).toMatch(/^1DIFF\//);
    const summary = url.match(/\/players\/(\d+)\/games\/9\/summary/);
    if (summary) {
      return publicIds.includes(Number(summary[1]))
        ? new Response(JSON.stringify({ gameId: 9, via: Number(summary[1]), players: [] }))
        : new Response("{}", { status: 404 });
    }
    if (url.endsWith("/api/v0/players/1/games/9")) return new Response(JSON.stringify(GAME));
    return new Response("{}", { status: 500 });
  });
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("getGameSummaryFromAnyPlayer", () => {
  it("asks only the player when their history is public", async () => {
    const calls = fakeAoe4world([1]);
    expect(await getGameSummaryFromAnyPlayer(1, 9)).toMatchObject({ via: 1 });
    expect(calls).toHaveLength(1);
  });

  it("goes through the opponent when the player's history is closed", async () => {
    fakeAoe4world([2]);
    expect(await getGameSummaryFromAnyPlayer(1, 9)).toMatchObject({ via: 2 });
  });

  it("gives back the 404 when no player has a public history", async () => {
    fakeAoe4world([]);
    await expect(getGameSummaryFromAnyPlayer(1, 9)).rejects.toMatchObject({ status: 404 });
  });
});

describe("getGameSummary", () => {
  it("turns aoe4world's 200 {error: 'No valid summaries found'} into a 404", async () => {
    const { getGameSummary } = await import("./client");
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ error: "No valid summaries found" })));
    await expect(getGameSummary(1, 9)).rejects.toMatchObject({ status: 404 });
  });
});
