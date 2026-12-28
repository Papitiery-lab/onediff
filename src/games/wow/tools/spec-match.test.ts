import { describe, expect, it } from "vitest";
import { FOREVER, DIMS, ESTIMATES, QUESTIONS, SOURCES, SPECS, effectiveWeights, key, matchSpecs, opinion, profileOf, shares, type Answers } from "./spec-match";

const run = (a: Answers) => { const p = profileOf(a); return matchSpecs(effectiveWeights(p), p); };
const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

describe("wow spec match", () => {
  it("knows the 40 specs and every one has an estimate", () => {
    expect(SPECS).toHaveLength(40);
    for (const s of SPECS) expect(ESTIMATES[key(s)], key(s)).toBeDefined();
  });
  it("tier lists only name real specs", () => {
    const all = new Set(SPECS.map(key));
    for (const s of SOURCES) for (const t of Object.values(s.tiers)) for (const k of t) expect(all.has(k), k).toBe(true);
  });
  it("Forever: 27 specs, tier lists name real specs, tanks and healers exist", () => {
    expect(FOREVER.specs).toHaveLength(27);
    const all = new Set(FOREVER.specs.map(key));
    for (const s of FOREVER.sources) for (const t of Object.values(s.tiers)) for (const k of t) expect(all.has(k), k).toBe(true);
    const p = profileOf({ role: 1 });
    expect(FOREVER.estimates[key(matchSpecs(effectiveWeights(p), p, FOREVER)[0])].role === "tank" || FOREVER.estimates[key(matchSpecs(effectiveWeights(p), p, FOREVER)[0])].also?.includes("tank")).toBe(true);
  });
  it("shares add up to 100", () => {
    expect(DIMS.reduce((s, d) => s + shares(profileOf({ goal: 0, role: 0 }).weights)[d], 0)).toBe(100);
  });
  it("a tank has no PvP opinion", () => { expect(opinion("Death Knight|Blood", "pvp")).toBeNull(); });
  it("the role asked for wins", () => {
    expect(ESTIMATES[key(run({ role: 1 })[0])].role).toBe("tank");
    expect(ESTIMATES[key(run({ role: 2 })[0])].role).toBe("heal");
    expect(ESTIMATES[key(run({ role: 0 })[0])].role).toBe("dps");
  });
  it("random profiles give many different first specs, none dominating", () => {
    const r = rng(5), wins: Record<string, number> = {}, N = 1500;
    for (let i = 0; i < N; i++) {
      const a: Answers = {};
      for (const q of QUESTIONS) a[q.id] = Math.floor(r() * q.answers.length);
      const k = key(run(a)[0]);
      wins[k] = (wins[k] ?? 0) + 1;
    }
    expect(Object.keys(wins).length).toBeGreaterThanOrEqual(18);
    expect(Math.max(...Object.values(wins)) / N).toBeLessThan(0.3);
  });
});
