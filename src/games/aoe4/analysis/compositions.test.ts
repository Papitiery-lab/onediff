import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));

import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import type { DataUnit } from "@/games/aoe4/data/counters";
import units from "@/games/aoe4/data/__fixtures__/units-counters.json";
import summary from "./__fixtures__/game-263557723-summary.json";
import { compositionsByPhase, idealMix, winningShare } from "./compositions";

// Real 2v2 on The Pit: Papitiery (Jin) and Algea (Scots) against FEDA (Vikings) and meftunroket (Byzantines).
// The unit fixture holds a subset of data.aoe4world units, so units outside it get no score.
const game = summary as unknown as GameSummary;
const phases = compositionsByPhase(game, units as unknown as DataUnit[], 8916202);

describe("compositionsByPhase", () => {
  it("splits the game at the first Castle Age", () => {
    expect(phases.map((p) => [p.age, p.from, p.to])).toEqual([
      [2, 0, 695],
      [3, 695, game.duration],
    ]);
  });

  it("puts the viewer's side first and compares with the other side's army", () => {
    const [mine, theirs] = phases[0].sides;
    expect(mine.players.map((p) => p.name).sort()).toEqual(["Algea", "Papitiery"]);
    expect(mine.enemy.find((u) => u.key === "limitanei")?.count).toBe(12);
    expect(mine.enemy.find((u) => u.key === "archer")?.count).toBe(34);
    expect(theirs.enemy.find((u) => u.key === "iron_pagoda")?.count).toBe(7);
  });

  it("leaves villagers and scouts out of the army", () => {
    const keys = phases.flatMap((p) => p.sides.flatMap((s) => s.enemy.map((u) => u.key)));
    expect(keys.some((k) => /villager|scout/.test(k))).toBe(false);
  });

  it("scores what each player built and suggests units of their civilization", () => {
    const me = phases[0].sides[0].players.find((p) => p.name === "Papitiery")!;
    const pagoda = me.produced.find((u) => u.key === "iron_pagoda")!;
    expect(pagoda.score).toBeGreaterThan(0);
    expect(pagoda.label).toBe("Pagode de fer");
    expect(me.score).not.toBeNull();
    expect(me.best.length).toBeGreaterThan(0);
    expect(me.best[0].score).toBeGreaterThanOrEqual(me.best.at(-1)!.score);
  });
});

describe("ideal army", () => {
  it("mixes the counters that win the trade, in shares that add up to 100 %", () => {
    const mix = idealMix([{ key: "a", score: 1.6 }, { key: "b", score: 1.3 }, { key: "c", score: 1.1 }, { key: "d", score: 0.7 }]);
    expect(mix.map((m) => m.key)).toEqual(["a", "b", "c"]);
    expect(mix.map((m) => m.share)).toEqual([0.6, 0.3, 0.1]);
    expect(idealMix([{ key: "d", score: 0.7 }, { key: "e", score: 0.9 }])).toEqual([{ key: "e", score: 0.9, share: 1 }]);
    expect(idealMix([])).toEqual([]);
  });

  it("counts the share of the army that holds the trade (not red)", () => {
    expect(winningShare([{ score: 1.2, count: 6 }, { score: 0.8, count: 4 }, { score: null, count: 10 }])).toBe(0.6);
    expect(winningShare([{ score: null, count: 3 }])).toBeNull();
  });

  it("gives each player of the real game an ideal mix and a share of winning units", () => {
    const me = phases[0].sides[0].players.find((p) => p.name === "Papitiery")!;
    expect(me.ideal.length).toBeGreaterThan(0);
    expect(me.ideal.reduce((n, m) => n + m.share, 0)).toBeCloseTo(1, 5);
    expect(me.winning).not.toBeNull();
  });
});
