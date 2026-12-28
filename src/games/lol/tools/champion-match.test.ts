import { describe, expect, it } from "vitest";
import raw from "./__fixtures__/champions-16.24.json";
import { LANES, QUESTIONS, ROLES, bestRoles, matchChampions, rolesOf, traitsOf, weightsOf, wantsOf, type Answers, type RawChampion } from "./champion-match";

const all = (raw as RawChampion[]).map(traitsOf);
const rnd = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const profile = (r: () => number): Answers => Object.fromEntries(QUESTIONS.map((q) => [q.id, Math.floor(r() * 4)]));

describe("champion match", () => {
  it("knows the lanes of every champion Riot publishes", () => {
    expect(all.filter((t) => t.lanes.length === 0).map((t) => t.id)).toEqual([]);
    expect(Object.keys(LANES).filter((id) => !all.some((t) => t.id === id))).toEqual([]);
  });
  it("weights sum to 100 and questions have four answers", () => {
    expect(Object.values(weightsOf({})).reduce((s, n) => s + n, 0)).toBe(100);
    expect(Object.values(weightsOf(profile(rnd(3)))).reduce((s, n) => s + n, 0)).toBe(100);
    for (const q of QUESTIONS) expect(q.answers).toHaveLength(4);
  });
  it("a player who wants to help the team gets Support first", () => {
    const share = rolesOf({ alone: 1, map: 1, help: 2, vision: 2, duo: 1, carry: 2 });
    expect(bestRoles(share)[0]).toBe("UTILITY");
  });
  it("every role can come out first, and no role takes more than 40 % of random players", () => {
    const r = rnd(7);
    const first: Record<string, number> = {};
    const N = 600;
    for (let i = 0; i < N; i++) { const top = bestRoles(rolesOf(profile(r)))[0]; first[top] = (first[top] ?? 0) + 1; }
    for (const role of ROLES) expect(first[role] ?? 0).toBeGreaterThan(0.08 * N);
    for (const role of ROLES) expect(first[role] ?? 0).toBeLessThan(0.4 * N);
  });
  it("many different champions can win and none wins for more than 12 % of random players", () => {
    const r = rnd(11);
    const wins = new Map<string, number>();
    const N = 800;
    for (let i = 0; i < N; i++) {
      const a = profile(r);
      const share = rolesOf(a);
      const top = matchChampions(all, wantsOf(a), weightsOf(a), share, undefined, bestRoles(share)[0])[0];
      wins.set(top.id, (wins.get(top.id) ?? 0) + 1);
    }
    expect(wins.size).toBeGreaterThanOrEqual(40);
    expect(Math.max(...wins.values())).toBeLessThan(0.12 * N);
  });
  it("a short-range wish ranks a melee champion above a ranged one", () => {
    const a: Answers = { range: 0, complexity: 1 };
    const out = matchChampions(all, wantsOf(a), weightsOf(a), rolesOf(a), undefined, "TOP");
    expect(traitsOf((raw as RawChampion[]).find((c) => c.id === out[0].id)!).melee).toBe(true);
  });
  it("only keeps the asked role", () => {
    const out = matchChampions(all, wantsOf({}), weightsOf({}), rolesOf({}), undefined, "UTILITY");
    expect(out.every((s) => s.role === "UTILITY")).toBe(true);
  });
});
