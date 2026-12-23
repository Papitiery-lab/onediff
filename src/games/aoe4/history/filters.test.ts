import { describe, expect, it } from "vitest";
import type { CustomGame } from "@/games/aoe4/relic/custom-games";
import { customFits, customOnPage, FORMATS, hasGames, ladderCounts, laddersFor, readFilter, TYPES } from "./filters";

const custom = (id: number, startedAt: number, size = 1): CustomGame => ({
  id, startedAt, duration: 600, map: null, mapName: "x",
  players: Array.from({ length: size * 2 }, (_, i) => ({ profileId: i + 1, name: `p${i}`, civ: null, team: i < size ? 0 : 1, won: i < size })),
});

describe("history filters", () => {
  it("asks aoe4world for the right ladders", () => {
    expect(laddersFor({ type: "all", format: "all" })).toBeNull();
    expect(laddersFor({ type: "rm", format: "all" })).toEqual(["rm_solo", "rm_team"]);
    expect(laddersFor({ type: "rm", format: "1v1" })).toEqual(["rm_solo"]);
    expect(laddersFor({ type: "qm", format: "team" })).toEqual(["qm_2v2", "qm_3v3", "qm_4v4"]);
    expect(laddersFor({ type: "all", format: "2v2" })).toEqual(["rm_2v2", "qm_2v2"]);
    expect(laddersFor({ type: "custom", format: "all" })).toEqual([]);
    // Never more than five requests for a choice.
    for (const type of TYPES) for (const format of FORMATS) expect((laddersFor({ type, format }) ?? []).length).toBeLessThanOrEqual(5);
  });

  it("keeps the addresses from before", () => {
    expect(readFilter({ mode: "rm_2v2" })).toEqual({ type: "rm", format: "2v2" });
    expect(readFilter({ mode: "qm_1v1" })).toEqual({ type: "qm", format: "1v1" });
    expect(readFilter({ file: "rm_solo" })).toEqual({ type: "rm", format: "1v1" });
    expect(readFilter({ file: "rm_team" })).toEqual({ type: "rm", format: "team" });
    expect(readFilter({ mode: "nope" })).toEqual({ type: "all", format: "all" });
    expect(readFilter({ type: "custom", format: "zzz" })).toEqual({ type: "custom", format: "all" });
    expect(readFilter({ format: "3v3", mode: "rm_solo" })).toEqual({ type: "all", format: "3v3" });
  });

  it("knows which choices are empty", () => {
    const counts = { rm_solo: 0, rm_team: 40, rm_2v2: 30, rm_3v3: 10, qm_1v1: 3 };
    expect(hasGames({ type: "rm", format: "1v1" }, counts, [])).toBe(false);
    expect(hasGames({ type: "rm", format: "team" }, counts, [])).toBe(true);
    expect(hasGames({ type: "rm", format: "4v4" }, counts, [])).toBe(false);
    expect(hasGames({ type: "all", format: "1v1" }, counts, [])).toBe(true);
    expect(hasGames({ type: "custom", format: "all" }, counts, [])).toBe(false);
    expect(hasGames({ type: "custom", format: "1v1" }, counts, [custom(1, 10)])).toBe(true);
    expect(hasGames({ type: "custom", format: "team" }, counts, [custom(1, 10)])).toBe(false);
    expect(hasGames({ type: "all", format: "4v4" }, counts, [custom(1, 10, 4)])).toBe(true);
    expect(customFits(custom(1, 10, 2), "2v2")).toBe(true);
  });

  it("counts games under the names the lists filter on", () => {
    const n = (games_count: number) => ({ games_count });
    // aoe4world: season counters at 0, all-time counters per size under "_elo".
    const counts = ladderCounts([{ rm_solo: n(0), rm_team: n(0), rm_1v1_elo: n(5), rm_2v2_elo: n(7), qm_3v3: n(2) }, { rm_2v2_elo: n(1), rm_4v4_elo: n(0) }]);
    expect(counts).toMatchObject({ rm_solo: 5, rm_team: 8, rm_2v2: 8, rm_4v4: 0, qm_3v3: 2 });
    expect(hasGames({ type: "rm", format: "2v2" }, counts, [])).toBe(true);
    expect(hasGames({ type: "rm", format: "1v1" }, counts, [])).toBe(true);
    expect(hasGames({ type: "rm", format: "4v4" }, counts, [])).toBe(false);
    expect(hasGames({ type: "qm", format: "team" }, counts, [])).toBe(true);
  });

  it("puts custom games on the page that holds their date", () => {
    const list = [custom(1, 500), custom(2, 250), custom(3, 50)];
    const iso = (s: number) => new Date(s * 1000).toISOString();
    // Page 1 holds games from 400 down to 200, and there are older ones.
    expect(customOnPage(list, [iso(400), iso(200)], 1, true).map((g) => g.id)).toEqual([1, 2]);
    // Page 2, the last: 190 down to 100, and what is older still.
    expect(customOnPage(list, [iso(190), iso(100)], 2, false).map((g) => g.id)).toEqual([3]);
    // A player with no other game: everything on the first page.
    expect(customOnPage(list, [], 1, false)).toHaveLength(3);
    expect(customOnPage(list, [], 2, false)).toHaveLength(0);
    // Each game on one page only.
    const p1 = customOnPage(list, [iso(400), iso(200)], 1, true), p2 = customOnPage(list, [iso(200), iso(100)], 2, false);
    expect(p1.filter((g) => p2.includes(g))).toHaveLength(0);
  });
});
