import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summary from "./__fixtures__/game-263845103-summary.json";
import { analyzeGame } from "./aoe4";
import { villagerGoal } from "./missed";
import { MIN_IMPACT, topPriorities } from "./priorities";

const game = summary as unknown as GameSummary;
const r = analyzeGame(game, 8916202)!;
const run = (facts = r.facts) => topPriorities({ summary: game, me: r.player, facts, economy: null, ages: [], timings: [], income10: 700 });

describe("topPriorities", () => {
  it("keeps at most 3 priorities, all above the minimum impact, biggest first", () => {
    const { top } = run();
    expect(top.length).toBeLessThanOrEqual(3);
    top.forEach((p) => expect(p.impact).toBeGreaterThanOrEqual(MIN_IMPACT));
    expect([...top].sort((a, b) => b.impact - a.impact)).toEqual(top);
  });
  it("shows nothing on a well-played game: no bank over the site's mark, no idle town center", () => {
    const calm = { ...r.facts, averageBank: 200 };
    const { top } = topPriorities({ summary: game, me: { ...r.player, buildOrder: [] }, facts: calm, economy: null, ages: [], timings: [], income10: 700 });
    expect(top).toEqual([]);
  });
  it("ignores a Feudal delay too small to matter", () => {
    const { top } = topPriorities({ summary: game, me: { ...r.player, buildOrder: [] }, facts: { ...r.facts, averageBank: 0 }, economy: null, ages: [{ age: "feudal", mine: 300, average: 285, diff: 15 }], timings: [], income10: 700 });
    expect(top.find((p) => p.id === "feudal")).toBeUndefined();
  });
  it("holds the Jin to 95 villagers, every other civ to 100, the Order of the Dragon included (Martin, 09/12)", () => {
    expect(villagerGoal("order_of_the_dragon")).toBe(100);
    expect(villagerGoal("jin_dynasty")).toBe(95);
    expect(villagerGoal("english")).toBe(100);
  });
  it("has no bank strength any more, and keeps the villager strength (Martin, 09/12)", () => {
    const strong = topPriorities({ summary: game, me: r.player, facts: { ...r.facts, averageBank: 0 }, economy: null, ages: [], timings: [], income10: 700 }).strengths.join(" ");
    expect(strong).not.toMatch(/Ressources bien dépensées/);
    expect(strong).toMatch(/villageois produits : objectif de 95 atteint|Production de villageois continue/);
  });
  it("never praises a continuous villager production for the Vikings (Martin, 09/12)", () => {
    const facts = { ...r.facts, villagersBuilt: 10, longestVillagerGap: { from: 100, to: 120 } };
    const run = (civilization: string) => topPriorities({ summary: game, me: { ...r.player, civilization }, facts, economy: null, ages: [], timings: [], income10: 700 }).strengths.join(" ");
    expect(run("english")).toMatch(/Production de villageois continue/);
    expect(run("vikings")).not.toMatch(/Production de villageois continue/);
  });
  it("turns the good verdicts of the Fights tab into strengths, and only the good ones", () => {
    const readings = [
      { key: "raid-reaction" as const, tone: "good" as const, title: "Réaction aux raids : 3 sur 3", detail: "" },
      { key: "superiority" as const, tone: "risky" as const, title: "Supériorité de 10:00 à 12:00", detail: "" },
    ];
    const { strengths } = topPriorities({ summary: game, me: { ...r.player, buildOrder: [] }, facts: { ...r.facts, kills: 0, losses: 0, averageBank: null }, economy: null, ages: [], timings: [], income10: 700, readings });
    expect(strengths.join(" ")).toMatch(/Réaction aux raids : 3 sur 3 : des unités produites/);
    expect(strengths.join(" ")).not.toMatch(/Supériorité/);
  });
  it("lists at most 3 strengths and never invents one on a game without data", () => {
    const { strengths } = run();
    expect(strengths.length).toBeLessThanOrEqual(3);
    const bare = { ...game, players: game.players.map((p) => ({ ...p, buildOrder: [] })) } as GameSummary;
    const empty = topPriorities({ summary: bare, me: { ...r.player, buildOrder: [] }, facts: { ...r.facts, kills: 0, losses: 0, averageBank: null, bank: null, longestVillagerGap: null, villagersBuilt: 0 }, economy: null, ages: [], timings: [], income10: 700 });
    expect(empty.strengths).toEqual([]);
  });
  it("praises a Feudal Age well ahead of the rank average, and a bank under the site's mark", () => {
    const { strengths } = topPriorities({ summary: game, me: r.player, facts: { ...r.facts, averageBank: 100 }, economy: null, ages: [{ age: "feudal", mine: 270, average: 300, diff: -30 }], timings: [], income10: 700 });
    expect(strengths.join(" ")).toMatch(/Féodal 30 s/);
  });
  it("flags units that lose their trades against the enemy army, costed, and not a handful of spears against cavalry", () => {
    const phase = (enemy: string, mine: string) => ({
      age: 3 as const, label: "", from: 0, to: 1,
      sides: [{ team: Number(r.player.team), players: [{ name: r.player.name, civilization: r.player.civilization, score: 0.4, best: [{ key: "knight", label: "Chevalier", score: 2 }], ideal: [], winning: null, produced: [{ key: mine, label: mine, count: 30, score: 0.4 }] }], enemy: [{ key: "e", label: enemy, count: 40 }] }],
    });
    const base = { summary: game, me: r.player, facts: { ...r.facts, averageBank: 0, kills: 10, losses: 40 }, economy: null, ages: [], timings: [], income10: 700, cost: () => 100 };
    const bad = topPriorities({ ...base, phases: [phase("Arbalétrier", "Archer")] }).top.find((p) => p.id === "choices");
    expect(bad?.impact).toBe(1800);
    const spears = topPriorities({ ...base, phases: [{ ...phase("Chevalier", "Lancier"), sides: [{ ...phase("Chevalier", "Lancier").sides[0], players: [{ ...phase("Chevalier", "Lancier").sides[0].players[0], produced: [{ key: "s", label: "Lancier", count: 20, score: 0.4 }] }] }] }] }).top.find((p) => p.id === "choices");
    expect(spears).toBeUndefined();
    // 08/12 audit: a player who won their trades overall is not blamed for unit choices.
    const traded = topPriorities({ ...base, facts: { ...base.facts, kills: 40, losses: 10 }, phases: [phase("Arbalétrier", "Archer")] }).top.find((p) => p.id === "choices");
    expect(traded).toBeUndefined();
  });
});

describe("topPriorities against the other side (08/12 audit)", () => {
  const foes = game.players.filter((p) => Number(p.team) !== Number(r.player.team));
  const foeBank = foes.map((p) => analyzeGame(game, Number(p.profileId))!.facts.averageBank ?? 0).reduce((a, b) => a + b, 0) / foes.length;
  const withBank = (averageBank: number) =>
    topPriorities({ summary: game, me: { ...r.player, buildOrder: [] }, facts: { ...r.facts, averageBank }, economy: null, ages: [], timings: [], income10: 700 }).top.find((p) => p.id === "bank");
  it("does not flag a bank the other side floats too", () => {
    expect(withBank(Math.max(1100, foeBank + 100))).toBeUndefined();
  });
  it("flags a bank well above the site's mark and the other side's", () => {
    const bank = withBank(Math.max(1500, foeBank + 1000));
    expect(bank).toBeDefined();
    expect(bank!.why).toMatch(/en face/);
  });
});
