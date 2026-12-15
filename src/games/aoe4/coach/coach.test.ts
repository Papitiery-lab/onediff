import { describe, expect, it } from "vitest";
import type { AccountGame } from "@/games/aoe4/aoe4world/accounts";
import type { GameFacts } from "@/games/aoe4/analysis/aoe4";
import { assess, coachLine, goalCatalog, levelFor, rankPosition, recurringDefects, streaks, weekStart, weeklyGoals } from "./coach";
import { winnersRange } from "@/games/aoe4/analysis/rank-marks";

let id = 0;
function game(result: "win" | "loss", civ = "jin_dynasty", rating = 1150, diff = 10): AccountGame {
  const game_id = ++id;
  const me = { profile_id: 1, name: "P", result, civilization: civ, rating, rating_diff: result === "win" ? diff : -diff };
  return {
    account: 1,
    me,
    game: { game_id, started_at: "2026-12-03T20:00:00Z", duration: 900, map: "Dry Arabia", kind: "rm_2v2", leaderboard: "rm_2v2", patch: 1, teams: [[{ player: me }]] },
  };
}
function facts(over: Partial<GameFacts> = {}): GameFacts {
  return {
    feudalAt: 330, castleAt: 800, imperialAt: null, villagersBuilt: 40,
    longestVillagerGap: { from: 100, to: 170 }, averageBank: 1200, rawBank: 1200, peakBank: null, bank: null,
    kills: 10, losses: 12, apm: 120, inactivePeriods: 0,
    scores: { total: 0, military: 0, economy: 0, technology: 0, society: 0 },
    ...over,
  };
}

describe("levelFor", () => {
  it("maps ratings to ladder bands", () => {
    expect(levelFor(1150)).toBe("Platine");
    expect(levelFor(1267)).toBe("Diamant");
    expect(levelFor(1650)).toBe("Conquérant");
    expect(levelFor(null)).toBeNull();
  });
});

describe("assess", () => {
  const games = [game("win"), game("loss"), game("win", "french"), game("win")];
  const f = new Map(games.map((g) => [g.game.game_id, facts()]));
  const a = assess(games, f);

  it("sums results, level and civilizations", () => {
    expect(a).toMatchObject({ games: 4, wins: 3, winRate: 75, rating: 1150, level: "Platine", ratingChange: 20 });
    expect(a.topCivs[0]).toMatchObject({ civilization: "jin_dynasty", games: 3 });
  });

  it("scores the skills from the analysed games", () => {
    const keys = a.axes.map((x) => x.key);
    // No rank on the games: fixed scales, and the Feudal timing is no longer an axis (Martin, 14/12).
    expect(keys).toEqual(["villagers", "bank", "trade"]);
    expect(a.axes.find((x) => x.key === "bank")!.score).toBeLessThan(50);
  });

  it("reads ranked games against the winners of the same mode and rank", () => {
    const ref = winnersRange("rm_2v2", "platine", "v15")!;
    const ranked = new Map(games.map((g) => [g.game.game_id, facts({ rank: { kind: "rm_2v2", bracket: "platine", marks: { v15: ref.med, bank: 0 } } })]));
    const r = assess(games, ranked);
    expect(r.axes.map((x) => x.key)).toEqual(["v15", "bank", "trade"]);
    const v15 = r.axes.find((x) => x.key === "v15")!;
    expect(v15.score).toBe(50);
    expect(v15.ref).toBe(ref.med);
    expect(r.axes.find((x) => x.key === "bank")!.score).toBeGreaterThan(75);
    expect(coachLine(r, { current: 1, currentKind: "win", bestWin: 1 }, [])).toMatch(/^Face aux gagnants de ton rang, ton point fort : ressources dépensées\. Le plus rentable à travailler : combats\.$/);
  });

  it("places a value among the winners", () => {
    const r = { n: 50, p25: 30, med: 40, p75: 50 };
    expect([rankPosition(30, r, false), rankPosition(40, r, false), rankPosition(50, r, false)]).toEqual([25, 50, 75]);
    expect(rankPosition(30, r, true)).toBe(75);
    expect(rankPosition(0, r, false)).toBe(0);
    expect(rankPosition(200, r, false)).toBe(100);
  });

  it("works without any analysed game", () => {
    expect(assess(games, new Map()).axes).toEqual([]);
  });
});

describe("weeklyGoals", () => {
  const history = Array.from({ length: 12 }, () => game("win"));
  const ref = (k: "v15" | "vLost20") => winnersRange("rm_2v2", "platine", k)!;
  // Ranked games: villagers at 15:00 well under the winners, villagers lost like their median.
  const ranked = (v15: number, vLost20: number, pressure = 8): GameFacts =>
    facts({ rank: { kind: "rm_2v2", bracket: "platine", marks: { v15, vLost20 } }, extra: { rating: 60, impact: 200, impactShare: 0.5, pressure } });

  it("picks one economy goal and one army goal on the winners of the rank, met in 3 games", () => {
    const f = new Map(history.map((g) => [g.game.game_id, ranked(ref("v15").p25 - 5, ref("vLost20").p75 + 3)]));
    const week = history.slice(0, 4);
    // Two games of the week reach the winners' median at 15:00.
    f.set(week[0].game.game_id, ranked(ref("v15").med + 1, 0));
    f.set(week[1].game.game_id, ranked(ref("v15").med, 0));
    const base = assess(history, f);
    const goals = weeklyGoals(base, week, f, history).filter((g) => g !== null);
    expect(goals.map((g) => g.key)).toEqual(["v15", "vLost20", "pressure"]);
    expect(goals[0]).toMatchObject({ title: `${Math.round(ref("v15").med)} villageois à 15:00`, target: 3, progress: 2, done: false });
    expect(goals[0].results).toEqual([false, false, true, true]);
    expect(goals[0].curve?.limit).toBe(Math.round(ref("v15").med));
  });

  it("aims at the stronger winners once past the median, and at pressure when the villagers are safe", () => {
    const f = new Map(history.map((g) => [g.game.game_id, ranked(ref("v15").p75 + 2, 0, 6)]));
    const goals = weeklyGoals(assess(history, f), [], f, history);
    expect(goals[0]).toMatchObject({ key: "v15", title: `${Math.round(ref("v15").p75)} villageois à 15:00` });
    expect(goals[1]).toMatchObject({ key: "pressure", title: "7 villageois adverses tués ou bloqués", progress: 0, results: [] });
  });

  it("falls back to fixed thresholds without a rank, and leaves a card empty when nothing fits (no volume goal)", () => {
    const f = new Map(history.map((g) => [g.game.game_id, facts()]));
    expect(weeklyGoals(assess(history, f), [], f, history).map((g) => g?.key ?? null)).toEqual(["bank", "villagers", null]);
    expect(weeklyGoals(assess(history, new Map()), history.slice(0, 10), new Map())).toEqual([null, null, null]);
  });

  it("follows the player's picks first, in their order, and fills a missing one", () => {
    const f = new Map(history.map((g) => [g.game.game_id, ranked(ref("v15").p25 - 5, ref("vLost20").p75 + 3, 8)]));
    const base = assess(history, f);
    expect(goalCatalog(base, f, history).map((c) => c.key)).toEqual(["v15", "feudal", "vLost20", "pressure", "rating"]);
    const keys = (slots: string[]) => weeklyGoals(base, [], f, history, slots).map((g) => g?.key ?? null);
    // Each card keeps its own choice: a goal, empty, or 1DIFF's pick (the economy first when no picked goal covers it).
    expect(keys(["pressure", "none", "auto"])).toEqual(["pressure", null, "v15"]);
    expect(keys(["auto", "rating", "auto"])).toEqual(["v15", "rating", "vLost20"]);
    // "income10" has no data here, and the old volume goals are gone: both cards go back to automatic.
    expect(keys(["income10", "pressure", "volume"])).toEqual(["v15", "pressure", "vLost20"]);
  });

  it("offers the 1DIFF goals on villagers, spending, MVP and the town center, from the player's own games", () => {
    const extra = (o: object) => ({ rating: 60, impact: 200, impactShare: 0.3, pressure: 4, teamGame: true, mvp: false, aggressor: false, idle: 15, vLost10: 1, vLost: 12, spent: 88, ...o });
    const f = new Map(history.map((g) => [g.game.game_id, facts({ extra: extra({}) })]));
    const week = history.slice(0, 3);
    f.set(week[0].game.game_id, facts({ extra: extra({ mvp: true, vLost10: 0, spent: 95 }) }));
    f.set(week[1].game.game_id, facts({ extra: extra({ mvp: true, vLost10: 0, vLost: 5 }) }));
    const base = assess(history, f);
    const keys = goalCatalog(base, f, history).map((c) => c.key);
    expect(keys).toEqual(expect.arrayContaining(["spent", "idle", "vLost10", "vLostGame", "rating", "mvp", "impactShare", "aggressor"]));
    const goals = weeklyGoals(base, week, f, history, ["mvp", "vLost10", "spent"]).filter((g) => g !== null);
    expect(goals.map((g) => [g.key, g.progress, g.target, g.done])).toEqual([
      ["mvp", 2, 2, true],
      ["vLost10", 2, 3, false],
      ["spent", 1, 3, false],
    ]);
    expect(goals[2].title).toBe("Dépenser 91 % de ce que tu récoltes");
    expect(weeklyGoals(base, week, f, history, ["vLostGame"])[0]?.title).toBe("Au plus 9 villageois perdus sur la partie");
  });

  it("still finds the faults that come back in the losses", () => {
    const lf = [0, 1, 2, 3].map(() => facts({ averageBank: 300 }));
    expect(recurringDefects(lf)[0]).toEqual({ key: "villagers", count: 4, of: 4 });
  });
});

describe("streaks and coach", () => {
  it("counts the current and best streaks, newest first", () => {
    const h = [game("win"), game("win"), game("win"), game("loss"), game("win"), game("win"), game("win"), game("win")];
    expect(streaks(h)).toEqual({ current: 3, currentKind: "win", bestWin: 4 });
  });

  it("encourages a winning streak", () => {
    const h = [game("win"), game("win"), game("win")];
    expect(coachLine(assess(h, new Map()), streaks(h), [])).toMatch(/3 victoires d'affilée/);
  });
});

describe("weekStart", () => {
  it("is Monday midnight in Paris", () => {
    // Thursday 3 December 2026, 21:00 in Paris.
    expect(weekStart(new Date("2026-12-03T20:00:00Z")).toISOString()).toBe("2026-11-29T23:00:00.000Z");
  });
});
