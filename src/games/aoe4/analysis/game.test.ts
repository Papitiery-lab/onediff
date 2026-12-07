import { describe, expect, it } from "vitest";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import summary from "./__fixtures__/game-263557723-summary.json";
import { analyzeWholeGame, buildSteps, itemKey, playedBuild, unitLines } from "./game";

// Real 2v2 game on The Pit (2 Dec 2026): Papitiery (Jin) and Algea (Scots) against FEDA (Vikings) and meftunroket (Byzantines).
const game = summary as unknown as GameSummary;

describe("itemKey", () => {
  it("merges age and terrain variants", () => {
    expect(itemKey("https://x/units/horse_archer_grassland_3")).toBe("horse_archer");
    expect(itemKey("https://x/buildings/age2_great_pasture")).toBe("great_pasture");
    expect(itemKey("https://x/units/kirkman_sco")).toBe("kirkman");
  });
});

describe("unitLines", () => {
  it("counts units produced and lost by type", () => {
    const algea = game.players.find((p) => p.name === "Algea")!;
    const horseman = unitLines(algea).find((u) => u.key === "horseman")!;
    expect(horseman).toMatchObject({ produced: 19, lost: 18 });
  });

  it("groups age variants and puts villagers last", () => {
    const me = game.players.find((p) => p.name === "Papitiery")!;
    const lines = unitLines(me);
    expect(lines.find((u) => u.key === "horse_archer")).toMatchObject({ produced: 14, lost: 9 });
    expect(lines.at(-1)?.key).toMatch(/villager/);
  });
});

describe("buildSteps", () => {
  it("lists first occurrences in order, without villagers", () => {
    const me = game.players.find((p) => p.name === "Papitiery")!;
    const steps = buildSteps(me);
    expect(steps[0]).toMatchObject({ at: 28, label: "Habitation" });
    expect(steps.find((s) => s.type === "Age")).toMatchObject({ at: 245, label: "Âge féodal" });
    expect(steps.some((s) => /villager/i.test(s.label))).toBe(false);
  });
});

describe("analyzeWholeGame", () => {
  const report = analyzeWholeGame(game, 8916202);

  it("puts the viewer's team first and covers every player", () => {
    expect(report.teams).toHaveLength(2);
    expect(report.teams[0].map((p) => p.player.name).sort()).toEqual(["Algea", "Papitiery"]);
    expect(report.teams.flat()).toHaveLength(4);
  });

  it("computes each player's share of the team", () => {
    const [mine] = report.teams;
    const eco = mine.reduce((s, p) => s + p.ecoShare, 0);
    expect(eco).toBeCloseTo(1);
    expect(mine.find((p) => p.player.name === "Papitiery")!.killShare).toBeCloseTo(16 / 37);
  });

  it("finds opponents' mistakes only", () => {
    const names = new Set(report.opportunities.map((o) => o.opponent));
    expect([...names].every((n) => n === "FEDA" || n === "meftunroket")).toBe(true);
    expect(report.opportunities.filter((o) => o.title === "Château tardif")).toHaveLength(2);
    expect(report.opportunities.find((o) => o.opponent === "meftunroket" && o.title.includes("Limitanei"))?.detail).toBe(
      "15 perdus sur 18 produits : cette unité ne passait pas contre vous.",
    );
  });

  it("works for a viewer not in the game", () => {
    const r = analyzeWholeGame(game, 1);
    expect(r.me).toBeNull();
    expect(r.opportunities).toEqual([]);
  });
});

describe("playedBuild", () => {
  const jin = game.players.find((p) => p.civilization === "jin_dynasty")!;
  const steps = playedBuild(jin, 600);
  it("lists every house placed, not only the first", () => {
    expect(steps.filter((s) => s.key === "house").map((s) => s.at)).toEqual([28, 416, 577]);
  });
  it("leaves villagers out and stays in time order within the span", () => {
    expect(steps.some((s) => /villager/.test(s.key ?? ""))).toBe(false);
    expect(steps.every((s, i) => s.at <= 600 && (i === 0 || s.at >= steps[i - 1].at))).toBe(true);
    expect(steps.find((s) => s.type === "Age")?.at).toBe(245);
  });
});
