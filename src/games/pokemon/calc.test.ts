import { describe, expect, it } from "vitest";
import { calcDamage, maxHp, noBoosts, NO_FIELD, statOf, type Combatant } from "./calc";
import { emptyPoints } from "./showdown";
import { speciesById, type Stat } from "./dex";

const mon = (id: string, over: Partial<Combatant> & { pts?: Partial<Record<Stat, number>> } = {}): Combatant => ({
  species: speciesById(id)!,
  item: "",
  ability: speciesById(id)!.abilities[0],
  nature: "Serious",
  points: { ...emptyPoints(), ...(over.pts ?? {}) },
  boosts: noBoosts(),
  burned: false,
  hpPct: 100,
  ...over,
});

describe("damage calculator", () => {
  it("computes level 50 stats with points", () => {
    const g = mon("garchomp", { nature: "Jolly", pts: { spe: 32 } });
    expect(statOf(g, "spe")).toBe(Math.floor((102 + 32 + 20) * 1.1));
    expect(maxHp(g)).toBe(108 + 75);
  });

  it("gives plausible damage, with and without a critical hit", () => {
    const att = mon("garchomp", { nature: "Jolly", pts: { atk: 32 } });
    const def = mon("incineroar", { pts: { hp: 32 } });
    const r = calcDamage(att, def, "earthquake", NO_FIELD, { crit: false });
    const c = calcDamage(att, def, "earthquake", NO_FIELD, { crit: true });
    expect(r.mult).toBe(2);
    expect(r.rolls).toHaveLength(16);
    expect(r.rolls[0]).toBeLessThan(r.rolls[15]);
    expect(c.max).toBeGreaterThan(r.max);
    expect(c.max / r.max).toBeGreaterThan(1.4);
    expect(c.max / r.max).toBeLessThan(1.6);
  });

  it("applies immunities, weather, spread and items", () => {
    const att = mon("garchomp", { pts: { atk: 32 } });
    expect(calcDamage(att, mon("rotom"), "earthquake", NO_FIELD, { crit: false }).note).toBe("immune");
    const sun = calcDamage(mon("charizard", { pts: { spa: 32 } }), mon("venusaur"), "heatwave", { ...NO_FIELD, weather: "sun" }, { crit: false });
    const plain = calcDamage(mon("charizard", { pts: { spa: 32 } }), mon("venusaur"), "heatwave", NO_FIELD, { crit: false });
    expect(sun.max / plain.max).toBeGreaterThan(1.4);
    const doubles = calcDamage(att, mon("tyranitar"), "earthquake", { ...NO_FIELD, doubles: true }, { crit: false });
    const singles = calcDamage(att, mon("tyranitar"), "earthquake", NO_FIELD, { crit: false });
    expect(doubles.max / singles.max).toBeCloseTo(0.75, 1);
    const orb = calcDamage({ ...att, item: "lifeorb" }, mon("tyranitar"), "earthquake", NO_FIELD, { crit: false });
    expect(orb.max / singles.max).toBeGreaterThan(1.25);
  });

  it("tells how many hits it takes", () => {
    const r = calcDamage(mon("garchomp", { pts: { atk: 32 } }), mon("pikachu"), "earthquake", NO_FIELD, { crit: false });
    expect(r.ko.possible).toBe(1);
    expect(calcDamage(mon("garchomp"), mon("snorlax"), "dragonclaw", NO_FIELD, { crit: false }).ko.guaranteed).not.toBe(1);
  });

  it("handles fixed damage and status moves", () => {
    expect(calcDamage(mon("machamp"), mon("snorlax"), "seismictoss", NO_FIELD, { crit: false }).max).toBe(50);
    expect(calcDamage(mon("machamp"), mon("snorlax"), "protect", NO_FIELD, { crit: false }).note).toBe("status");
  });
});

import { koChance as _koChance } from "./calc";
describe("koChance", () => {
  const r = { rolls: Array.from({ length: 16 }, (_, i) => 50 + i), min: 50, max: 65, minPct: 0, maxPct: 0, hp: 120, hits: [1, 1] as [number, number], mult: 1, ko: { guaranteed: null, possible: null, chance: 0 }, note: "none" as const };
  it("is exact over the 16 rolls", () => {
    expect(_koChance(r, 100, 1)).toBe(0);
    expect(_koChance(r, 100, 2)).toBeCloseTo(66 / 256, 5);
    expect(_koChance(r, 100, 3)).toBe(1);
    expect(_koChance({ ...r, note: "immune" as const }, 100, 2)).toBe(0);
  });
});
