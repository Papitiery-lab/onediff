import { describe, expect, it } from "vitest";
import { cleanFight, fightStats, rate, type Fight } from "./fights";

const f = (i: number, win: boolean, opp: string[], extra: Partial<Fight> = {}): Fight => ({
  id: `f${i}`, at: `2026-12-${String(i).padStart(2, "0")}T10:00:00Z`, mode: "1v1", win, mine: "cra", opp, oppName: "", note: "", ...extra,
});

describe("fightStats", () => {
  const list = [f(1, true, ["iop"]), f(2, false, ["iop"]), f(3, false, ["iop"]), f(4, true, ["sram"], { rating: 1500 }), f(5, true, ["sram"]), f(6, true, ["sram"], { rating: 1530 }), f(7, true, ["sram"], { mode: "3v3", opp: ["sram", "", ""] })];
  const s = fightStats(list);
  it("lists the ratings oldest first, whatever the order of the fights", () => {
    const scrambled = [f(6, true, ["sram"], { rating: 1530 }), f(4, true, ["sram"], { rating: 1500 }), f(5, false, ["sram"], { rating: 1515 })];
    expect(fightStats(scrambled).ratings.map((r) => r.rating)).toEqual([1500, 1515, 1530]);
  });
  it("counts totals and modes", () => {
    expect(s.total).toEqual({ n: 7, w: 5 });
    expect(rate(s.total)).toBe(71);
    expect(s.byMode["3v3"].n).toBe(1);
    expect(s.byMode["2v2"].n).toBe(0);
  });
  it("finds streaks and form, newest first", () => {
    expect(s.streak).toEqual({ win: true, n: 4 });
    expect(s.bestWinStreak).toBe(4);
    expect(s.form).toHaveLength(7);
    expect(s.form[0]).toBe(true);
  });
  it("lists the classes to work on and the ones that go well, with at least 3 fights", () => {
    expect(s.toWorkOn.map(([c]) => c)).toEqual(["iop"]);
    expect(s.strengths.map(([c]) => c)).toEqual(["sram"]);
  });
  it("keeps rating notes oldest first", () => expect(s.ratings.map((r) => r.rating)).toEqual([1500, 1530]));
  it("handles an empty log", () => {
    const e = fightStats([]);
    expect(e.total.n).toBe(0);
    expect(e.streak.n).toBe(0);
  });
});

describe("cleanFight", () => {
  it("accepts a valid fight and trims it", () => {
    const c = cleanFight({ id: "a1", at: "2026-12-26T10:00:00Z", mode: "2v2", win: true, mine: "cra", opp: ["iop", "Bad Slug!", "sram", "xelor"], oppName: "x".repeat(99), rating: 1234.6 });
    expect(c?.opp).toEqual(["iop", "", "sram"]);
    expect(c?.oppName).toHaveLength(40);
    expect(c?.rating).toBe(1235);
  });
  it("refuses wrong data", () => {
    expect(cleanFight({ id: "a", at: "nope", mode: "1v1", win: true })).toBeNull();
    expect(cleanFight({ id: "a", at: "2026-12-26T10:00:00Z", mode: "5v5", win: true })).toBeNull();
    expect(cleanFight(null)).toBeNull();
  });
});
