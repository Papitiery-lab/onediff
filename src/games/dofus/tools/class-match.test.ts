import { describe, expect, it } from "vitest";
import { CLASSES, DIMS, ESTIMATES, MODES, OPINION_SOURCES, QUESTIONS, bestMode, difficultyFit, effectiveWeights, isUnrated, matchClasses, opinion, profileOf, shares, tierOf, type Answers } from "./class-match";

const run = (a: Answers) => {
  const p = profileOf(a);
  return matchClasses(effectiveWeights(p), p);
};
/** Small seeded generator so the test never changes. */
const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

describe("class match", () => {
  it("rates all 20 classes, and the tier lists only name real classes", () => {
    expect(CLASSES).toHaveLength(20);
    for (const c of CLASSES) expect(ESTIMATES[c].modes.every((m) => MODES.includes(m))).toBe(true);
    for (const s of OPINION_SOURCES) for (const t of Object.values(s.tiers)) for (const c of t) expect(CLASSES).toContain(c);
  });
  it("a class is in at most one tier of a source", () => {
    for (const s of OPINION_SOURCES) for (const c of CLASSES) expect(Object.values(s.tiers).filter((t) => t.includes(c)).length).toBeLessThanOrEqual(1);
  });
  it("Bellaphone has no public opinion: apart, never ranked", () => {
    expect(isUnrated("bellaphone")).toBe(true);
    const r = run({});
    expect(r.unrated).toEqual(["bellaphone"]);
    expect(r.ranked.map((x) => x.cls)).not.toContain("bellaphone");
    expect(r.ranked).toHaveLength(19);
  });
  it("averages the tiers: Pandawa is S in three 1v1/solo lists", () => {
    expect(tierOf(OPINION_SOURCES[0], "pandawa")).toBe("S");
    expect(opinion("pandawa", "koli")?.n).toBe(4);
    expect(opinion("forgelance", "solo")?.n).toBe(1);
  });
  it("difficulty fit: a beginner is not sent to a technical class", () => {
    expect(difficultyFit(1, 1)).toBe(5);
    expect(difficultyFit(3, 1)).toBeLessThan(difficultyFit(2, 1));
    expect(difficultyFit(3, 3)).toBe(5);
  });
  it("shares add up to 100", () => {
    expect(DIMS.reduce((s, d) => s + shares(profileOf({ goal: 0, feelDamage: 0 }).weights)[d], 0)).toBe(100);
  });
  it("different players get different classes", () => {
    const answerFor = (pick: Record<string, number>): Answers => pick;
    // Hard-hitting melee Kolizéum player vs. a patient solo farmer vs. a multi-account team builder.
    const melee = run(answerFor({ goal: 0, fightStyle: 0, feelDamage: 0, pace: 0, experience: 1 })).ranked[0].cls;
    const farmer = run(answerFor({ goal: 1, farm: 0, dungeons: 1, pace: 2, feelDamage: 2, fightStyle: 3 })).ranked[0].cls;
    const team = run(answerFor({ goal: 3, accounts: 3, company: 3, partner: 1, elements: 2, complexity: 2 })).ranked[0].cls;
    expect(new Set([melee, farmer, team]).size).toBe(3);
    expect(["iop", "sacrieur", "ecaflip", "ouginak", "sram"]).toContain(melee);
  });
  it("very different random profiles give many different first classes, none dominating", () => {
    const r = rng(7);
    const wins: Record<string, number> = {};
    const N = 3000;
    for (let i = 0; i < N; i++) {
      const a: Answers = {};
      for (const q of QUESTIONS) a[q.id] = Math.floor(r() * q.answers.length);
      const c = run(a).ranked[0].cls;
      wins[c] = (wins[c] ?? 0) + 1;
    }
    expect(Object.keys(wins).length).toBeGreaterThanOrEqual(15);
    expect(Math.max(...Object.values(wins)) / N).toBeLessThan(0.3);
  });
  it("a player who loves traps at range, or summons, or AP removal, can get the matching class", () => {
    const top3 = (a: Answers) => run(a).ranked.slice(0, 3).map((x) => x.cls);
    expect(top3({ fightStyle: 2, hurt: 1, feelDamage: 0, risk: 0, complexity: 2, experience: 2 })).toContain("sram");
    expect(top3({ hurt: 2, defense: 1, fightStyle: 2, complexity: 1 })).toContain("osamodas");
    expect(top3({ hurt: 0, fightStyle: 2, complexity: 2, experience: 3 })).toContain("xelor");
  });
  it("the way to play follows the answers, among the class's own modes", () => {
    const p = profileOf({ hurt: 2 });
    expect(bestMode("osamodas", p)).toBe("inv");
    expect(bestMode("iop", p)).toBe("mono");
  });
});
