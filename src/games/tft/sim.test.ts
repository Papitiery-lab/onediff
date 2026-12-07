import { describe, expect, it } from "vitest";
import { simulate, toSimUnit, type SimUnit } from "./sim";
import { activeTraits, parseTeam, type BuilderChampion, type BuilderTrait } from "./team";

const unit = (over: Partial<SimUnit>): SimUnit => ({ id: "x", name: "X", icon: "", ability: null, hp: 600, armor: 30, mr: 30, ad: 60, as: 0.7, range: 1, mana: 0, startMana: 0, ...over });

describe("simulate", () => {
  it("the sturdier, harder-hitting team wins", () => {
    const r = simulate([unit({ hp: 1200, ad: 100 })], [unit({})]);
    expect(r.winner).toBe("a");
    expect(r.events.some((e) => e.kind === "death" && e.unit === 1)).toBe(true);
  });
  it("is deterministic and mirrors", () => {
    const a = [unit({ id: "a" }), unit({ id: "b", range: 4, hp: 400 })];
    expect(simulate(a, a)).toEqual(simulate(a, a));
    expect(simulate([unit({ hp: 900 })], [unit({})]).winner).toBe("a");
    expect(simulate([unit({})], [unit({ hp: 900 })]).winner).toBe("b");
  });
  it("casts when the mana is full", () => {
    const r = simulate([unit({ mana: 20, ad: 80, ability: "Boom" })], [unit({ hp: 5000 })]);
    expect(r.events.filter((e) => e.kind === "cast").length).toBeGreaterThan(0);
  });
  it("ends in a draw when nobody can hurt anybody", () => {
    expect(simulate([unit({ ad: 0 })], [unit({ ad: 0 })]).winner).toBe("draw");
  });
  it("falls back on plain stats when a champion has none", () => {
    expect(toSimUnit({ id: "a", name: "A", icon: "", ability: null, stats: null }).hp).toBe(500);
  });
});

describe("team builder", () => {
  const ch = (id: string, traits: string[]): BuilderChampion => ({ id, name: id, cost: 1, icon: "", traits, stats: null, ability: null });
  const traits: BuilderTrait[] = [
    { id: "t1", name: "Arcanist", icon: "", tiers: [2, 4, 6], kind: "Class" },
    { id: "t2", name: "Solo", icon: "", tiers: [], kind: "Origin" },
  ];
  it("finds the highest tier reached and the next one", () => {
    const r = activeTraits([ch("a", ["Arcanist"]), ch("b", ["Arcanist", "Solo"]), ch("c", ["Arcanist"])], traits);
    const arc = r.find((x) => x.trait.name === "Arcanist")!;
    expect([arc.count, arc.tier, arc.next]).toEqual([3, 2, 4]);
    expect(r.find((x) => x.trait.name === "Solo")!.tier).toBe(1);
  });
  it("puts inactive traits last", () => {
    const r = activeTraits([ch("a", ["Arcanist"]), ch("b", ["Solo"])], traits);
    expect(r[0].trait.name).toBe("Solo");
  });
  it("reads a shared team, ignoring unknown and repeated ids", () => {
    expect(parseTeam("a,zzz,a,b", [ch("a", []), ch("b", [])], 10).map((c) => c.id)).toEqual(["a", "b"]);
  });
});
