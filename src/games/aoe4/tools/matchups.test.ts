import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import { matchupsOf, matrix, type MatchupStat } from "./matchups";

const m = (civilization: string, other: string, win_rate: number, games_count = 500): MatchupStat => ({
  civilization, other_civilization: other, win_rate, win_count: 0, games_count, duration_median: 1300,
});
const data = [m("french", "english", 55), m("english", "french", 45), m("french", "mongols", 48), m("french", "rus", 60, 10), m("french", "french", 50)];

describe("matchups", () => {
  it("builds a square table sorted by label", () => {
    const t = matrix(data, (s) => s);
    expect(t.civs).toEqual(["english", "french", "mongols", "rus"]);
    expect(t.cell("french", "english")?.win_rate).toBe(55);
    expect(t.cell("mongols", "french")).toBeUndefined();
  });
  it("lists one civ's matchups, best first, mirror and small samples apart", () => {
    const r = matchupsOf(data, "french");
    expect(r.all.map((x) => x.other_civilization)).toEqual(["english", "mongols"]);
    expect(r.tooFew.map((x) => x.other_civilization)).toEqual(["rus"]);
  });
});
