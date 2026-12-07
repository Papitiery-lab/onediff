import { describe, expect, it } from "vitest";
import summary from "./__fixtures__/game-263845103-summary.json";
import type { GameSummary } from "@/games/aoe4/aoe4world/types";
import { BANK_WEIGHT, bankPhase, bankSamples, bankSummary, type BankSample } from "./bank";
import { computeFacts, findings } from "./aoe4";

const game = summary as unknown as GameSummary;

describe("bankPhase", () => {
  const ages = { castleAt: 800, imperialAt: 1500 };
  it("follows the age, and the population cap over everything", () => {
    expect(bankPhase(400, ages, 60)).toBe("early");
    expect(bankPhase(900, ages, 120)).toBe("castle");
    expect(bankPhase(1600, ages, 150)).toBe("imperial");
    expect(bankPhase(1600, ages, 195)).toBe("maxed");
    expect(bankPhase(900, { castleAt: null, imperialAt: null }, 50)).toBe("early");
  });
});

describe("bankSummary", () => {
  const s = (at: number, amount: number, phase: BankSample["phase"]): BankSample => ({ at, amount, phase, weight: BANK_WEIGHT[phase] });
  it("weighs a Feudal float in full and an Imperial or maxed float hardly at all", () => {
    const early = bankSummary([s(300, 2000, "early"), s(320, 2000, "early")])!;
    const late = bankSummary([s(1600, 2000, "imperial"), s(1620, 2000, "maxed")])!;
    expect(early.weighted).toBe(2000);
    expect(late.weighted).toBe(250);
    expect(late.average).toBe(2000);
    expect(early.worstPhase).toBe("early");
  });
  it("names the phase that weighs most", () => {
    const b = bankSummary([s(400, 600, "early"), s(900, 3000, "castle"), s(1700, 5000, "maxed")])!;
    expect(b.worstPhase).toBe("castle");
    expect(b.peak).toMatchObject({ at: 900, phase: "castle" });
    expect(b.byPhase).toEqual({ early: 600, castle: 3000, maxed: 5000 });
  });
});

describe("weighted bank on a real game", () => {
  it("counts a late-game float far less than the plain average", () => {
    for (const p of game.players) {
      const f = computeFacts(p);
      expect(f.rawBank).not.toBeNull();
      expect(f.averageBank!).toBeLessThanOrEqual(f.rawBank!);
      const samples = bankSamples(p, f);
      expect(samples.every((x) => x.at >= 300)).toBe(true);
    }
    const papi = computeFacts(game.players.find((p) => p.name === "Papitiery")!);
    const text = findings(papi).find((x) => x.title.includes("ressources"));
    if (text) expect(text.detail).toMatch(/Réserve moyenne/);
  });
});

describe("age-up allowance", () => {
  const ages = { feudalAt: 400, castleAt: 900, imperialAt: 1500 };
  it("lets a player save for the next age-up", async () => {
    const { ageUpAllowance, AGE_UP_COST } = await import("./bank");
    expect(ageUpAllowance(300, ages)).toBe(AGE_UP_COST.feudal);
    expect(ageUpAllowance(800, ages)).toBe(AGE_UP_COST.castle);
    expect(ageUpAllowance(1400, ages)).toBe(AGE_UP_COST.imperial);
  });
  it("gives nothing between two age-ups", async () => {
    const { ageUpAllowance } = await import("./bank");
    expect(ageUpAllowance(600, ages)).toBe(0);
    expect(ageUpAllowance(1700, ages)).toBe(0);
  });
});
