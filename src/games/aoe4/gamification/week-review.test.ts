import { describe, expect, it } from "vitest";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import type { Axis, FactsById, Goal } from "@/games/aoe4/coach/coach";
import { parisWeekday, weekBounds, weekReview } from "./week-review";

const game = (id: number, at: string, result: "win" | "loss", civ = "jin_dynasty"): AccountGame =>
  ({ account: 1, game: { game_id: id, started_at: at, map: "Dry Arabia", duration: 1500 }, me: { result, civilization: civ, rating_diff: result === "win" ? 12 : -10 } }) as unknown as AccountGame;
const facts = (ratings: Record<number, number>): FactsById => new Map(Object.entries(ratings).map(([id, rating]) => [Number(id), { extra: { rating } } as never]));
const axis = (key: Axis["key"], score: number, value: number, ref?: number): Axis => ({ key, label: key, value, display: String(value), score, games: 5, ref });
const goal = (key: string, results: boolean[], done = false): Goal => ({ key, title: key, detail: "", target: 3, progress: results.filter(Boolean).length, done, results });

describe("week review", () => {
  // Monday 21 December 2026, 00:00 in Paris.
  const monday = new Date("2026-12-20T23:00:00.000Z");
  const week = [game(1, "2026-12-21T19:00:00Z", "win"), game(2, "2026-12-21T20:00:00Z", "loss"), game(3, "2026-12-24T21:00:00Z", "win", "ottomans"), game(4, "2026-12-27T22:30:00Z", "win")];

  it("counts the week day by day and civ by civ, in Paris time", () => {
    const r = weekReview(week, [], facts({ 1: 60, 3: 84 }), [], []);
    expect(r.days.map((d) => d.wins + d.losses)).toEqual([2, 0, 0, 1, 0, 0, 1]);
    expect(r.civs).toEqual([{ civ: "jin_dynasty", games: 3, wins: 2, losses: 1 }, { civ: "ottomans", games: 1, wins: 1, losses: 0 }]);
    expect(r.best).toMatchObject({ rating: 84, civ: "ottomans", gameId: 3, day: 3 });
    expect(r.recap).toMatchObject({ games: 4, wins: 3, losses: 1, ratingGain: 26 });
  });

  it("sorts goals and axes into what worked and what is to review", () => {
    const axes = [axis("v15", 70, 46, 43), axis("income10", 20, 1048, 1183), axis("trade", 5, 1)];
    const r = weekReview(week, [], facts({}), [goal("feudal", [true, true, false, true]), goal("vLost10", [false, false, true, false])], axes);
    expect(r.worked.map((p) => p.key)).toEqual(["v15", "feudal"]);
    expect(r.toReview.map((p) => p.key)).toEqual(["income10", "vLost10"]);
    // The thing to work on is the weakest axis, with or without a rank reference.
    expect(r.next?.key).toBe("trade");
  });

  it("says a short week is too short instead of guessing", () => {
    const r = weekReview(week.slice(0, 2), [], facts({}), [goal("feudal", [true, true])], [axis("v15", 70, 46, 43)]);
    expect(r).toMatchObject({ enough: false, missing: 1, worked: [], toReview: [] });
    expect(r.next?.key).toBe("v15");
  });

  it("steps week by week across the clock change", () => {
    expect(weekBounds(monday, 0)).toEqual({ from: monday, to: new Date("2026-12-27T23:00:00.000Z") });
    expect(weekBounds(monday, 1).from).toEqual(new Date("2026-12-13T23:00:00.000Z"));
    // Monday 26 October 2026 is the day after the change to winter time: 9 weeks back lands on a summer-time Monday.
    expect(weekBounds(monday, 9).from).toEqual(new Date("2026-10-18T22:00:00.000Z"));
    expect(parisWeekday(new Date("2026-12-27T23:30:00Z"))).toBe(0);
  });
});
