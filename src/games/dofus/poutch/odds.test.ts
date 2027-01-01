import { describe, expect, it } from "vitest";
import { CATALOG } from "../catalog";
import { RIVALS, rivalsOf } from "../rivals";
import { byClass, playOut, rateOf, shuffled, teamsOf } from "./odds";
import { heroOf } from "./setup";
import { steadyClock } from "./steady-clock";

steadyClock();

const CLASSES = CATALOG.classes.map((c) => c.s);
const builds = new Map(RIVALS.map((b) => [b.id, b]));
const hero = (cls: string) => heroOf({ cls, buildId: rivalsOf(cls)[0].id }, builds, CATALOG, false);

describe("the chances of a team", () => {
  it("meets every class, in teams of different classes that go together", () => {
    for (const size of [1, 2, 3]) {
      const teams = teamsOf(size, CLASSES);
      expect(new Set(teams.flat()).size).toBe(CLASSES.length);
      for (const t of teams) expect(new Set(t).size).toBe(size);
      expect(new Set(teams.map((t) => [...t].sort().join())).size).toBe(teams.length);
    }
    expect(teamsOf(2, CLASSES).length).toBeGreaterThan(60);
  });
  it("shuffles without losing anyone, the same way for a seed", () => {
    const l = teamsOf(2, CLASSES);
    expect([...shuffled(l, 7)].map(String).sort()).toEqual(l.map(String).sort());
    expect(shuffled(l, 7)).toEqual(shuffled(l, 7));
    expect(shuffled(l, 7)).not.toEqual(l);
  });
  it("is less sure of itself with few fights", () => {
    const of = (won: number, n: number) => rateOf(Array.from({ length: n }, (_, i) => ({ won: i < won })));
    expect(of(40, 80).pct).toBe(50);
    expect(of(40, 80).off).toBeLessThan(12);
    expect(of(4, 8).off).toBeGreaterThan(25);
    expect(of(3, 3).off).toBeGreaterThan(20);
    expect(of(0, 0).pct).toBe(0);
  });
  it("puts the hardest classes first", () => {
    expect(byClass([{ team: ["iop", "cra"], won: true }, { team: ["iop", "feca"], won: false }]).map((x) => [x.cls, x.pct])).toEqual([["feca", 0], ["iop", 50], ["cra", 100]]);
  });
  it("plays a fight to its end: who can hardly hit loses", () => {
    const weak = { ...hero("iop"), sheet: { ...hero("iop").sheet, life: 300, ap: 2 } };
    expect(playOut({ heroes: [hero("cra"), weak], arena: 0, seed: 3, ms: 30 })).toBe(true);
    expect(playOut({ heroes: [weak, hero("cra")], arena: 1, seed: 3, ms: 30 })).toBe(false);
  });
});
