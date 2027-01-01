import { describe, expect, it } from "vitest";
import { calendarOf, cleanFight, fightStats, momentsOf, rate, weekOf, type Fight } from "./fights";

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
  it("groups the fights by team, whatever the order of the teammates, once every teammate is noted", () => {
    const team = (i: number, win: boolean, ally: string[], mode: Fight["mode"] = "3v3") => f(i, win, ["iop"], { mode, ally });
    const { byTeam } = fightStats([team(1, true, ["eniripsa", "sram"]), team(2, false, ["sram", "eniripsa"]), team(3, true, ["sram", ""]), team(4, true, ["eniripsa"], "2v2"), f(5, true, ["iop"])]);
    expect(byTeam).toEqual([{ team: ["cra", "eniripsa", "sram"], tally: { n: 2, w: 1 } }, { team: ["cra", "eniripsa"], tally: { n: 1, w: 1 } }]);
  });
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
  it("keeps as many teammates as the mode has", () => {
    const base = { id: "a1", at: "2026-12-26T10:00:00Z", win: true, mine: "cra", opp: [], ally: ["iop", "sram", "xelor"] };
    expect(cleanFight({ ...base, mode: "3v3" })?.ally).toEqual(["iop", "sram"]);
    expect(cleanFight({ ...base, mode: "2v2" })?.ally).toEqual(["iop"]);
    expect(cleanFight({ ...base, mode: "1v1" })?.ally).toBeUndefined();
  });
  it("refuses wrong data", () => {
    expect(cleanFight({ id: "a", at: "nope", mode: "1v1", win: true })).toBeNull();
    expect(cleanFight({ id: "a", at: "2026-12-26T10:00:00Z", mode: "5v5", win: true })).toBeNull();
    expect(cleanFight(null)).toBeNull();
  });
});

describe("when the player plays", () => {
  // Local times, as the player sees them. 1 January 2027 is a Friday.
  const now = new Date(2027, 0, 1, 17, 0).getTime();
  const on = (i: number, win: boolean, ...d: [number, number, number, number]) => f(i, win, ["iop"], { at: new Date(...d).toISOString() });
  const list = [on(1, true, 2027, 0, 1, 9), on(2, false, 2026, 11, 31, 23), on(3, true, 2026, 11, 31, 1), on(4, true, 2026, 11, 28, 0), on(5, false, 2026, 11, 27, 14), on(6, true, 2020, 1, 1, 20)];
  it("gives one column per week, Monday first, without the days to come", () => {
    const c = calendarOf(list, now, 4);
    expect(c.map((w) => w.length)).toEqual([7, 7, 7, 5]);
    expect(c[3].map((d) => [d.n, d.w])).toEqual([[1, 1], [0, 0], [0, 0], [2, 1], [1, 1]]);
    expect(c[2][6]).toMatchObject({ n: 1, w: 0 });
    expect(c.every((w) => new Date(w[0].at).getDay() === 1)).toBe(true);
  });
  it("counts the week from Monday midnight", () => {
    expect(weekOf(list, now)).toEqual({ n: 4, w: 3 });
  });
  it("sorts the results by moment of the day", () => {
    expect(momentsOf(list)).toEqual({ morning: { n: 1, w: 1 }, afternoon: { n: 1, w: 0 }, evening: { n: 2, w: 1 }, night: { n: 2, w: 2 } });
  });
});
