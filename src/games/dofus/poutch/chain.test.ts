import { describe, expect, it } from "vitest";
import { per } from "./bonus";
import { solver, type Base, type State } from "./chain";
import { at, type Cell } from "./grid";
import items from "../data/items.json";
import type { Item } from "../model";
import { spellsOf, weaponOf, type SimSpell } from "./spells";

const ME = at(2, 10);
const go = (dx: number, dy = 0): Cell => ({ x: ME.x + dx, y: ME.y + dy });
const base: Base = { atk: { chars: per((e) => (e === "air" ? 900 : 100)), power: 200, damage: 30, elementDamage: per(() => 30), critDamage: 40, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, level: 200 }, ap: 11, range: 3, crit: 40 };
const target = { resistPct: per(() => 0), resistFlat: per(() => 0) };
const start = (dummy = go(4)): State => ({ places: { me: ME, dummy, walls: new Set(), meBefore: null, dummyBefore: null, carried: false }, active: [], spent: 0, turn: 1, casts: [] });

describe("the best turn", () => {
  it("counts less on a target that keeps out blows from afar, or critical hits", () => {
    const best = (held?: { crit: number; melee: number; ranged: number }) => solver(spellsOf(9), base, { ...target, ...(held ? { held } : {}) }, 200).here(start(go(6))).damage;
    const bare = best();
    expect(best({ crit: 0, melee: 0, ranged: 0 })).toBe(bare);
    expect(best({ crit: 0, melee: 0, ranged: 30 })).toBeLessThan(bare * 0.75);
    expect(best({ crit: 100, melee: 0, ranged: 0 })).toBeLessThan(bare);
    expect(best({ crit: 0, melee: 30, ranged: 0 })).toBe(bare);
  }, 20000);
  for (const cls of [11, 9, 8, 4, 2, 20]) it(`holds the rules for class ${cls}`, () => {
    const spells = spellsOf(cls);
    const s = solver(spells, base, target, 200);
    const r = s.here(start());
    const w = s.walking(start(), 5);
    expect(r.damage).toBeGreaterThan(0);
    expect(w.damage).toBeGreaterThanOrEqual(r.damage);
    const count = new Map<number, number>();
    for (const x of w.steps) count.set(x.spell.id, (count.get(x.spell.id) ?? 0) + 1);
    for (const x of w.steps) {
      if (x.spell.perTurn !== null) expect(count.get(x.spell.id)).toBeLessThanOrEqual(x.spell.perTurn);
      // Never a spell and its variant.
      if (x.spell.variantOf != null) expect(count.has(x.spell.variantOf)).toBe(false);
    }
  }, 20000);
  it("finds what trying every order finds", () => {
    const pool = spellsOf(9).filter((s) => ["Tirs Puissants", "Flèche Cinglante", "Flèche Boomerang", "Flèche de Recul"].includes(s.name[0]));
    const small = { ...base, ap: 9 };
    let top = 0;
    // One spell at a time, from the state the previous one left: each order gets its own total.
    const every = (order: SimSpell[]) => {
      const only = solver(order, small, target, 200).ordered(start(), order);
      if (only === null) return;
      top = Math.max(top, only);
      for (const s of pool) every([...order, s]);
    };
    for (const s of pool) every([s]);
    expect(solver(pool, small, target, 200).here(start()).damage).toBe(Math.round(top));
  });
  it("casts a boost first, and does without one that nothing follows", () => {
    const pool = spellsOf(9).filter((s) => ["Tirs Puissants", "Flèche Cinglante"].includes(s.name[0]));
    expect(solver(pool, base, target, 200).here(start()).steps.map((x) => x.spell.name[0])[0]).toBe("Tirs Puissants");
    expect(solver(pool, { ...base, ap: 3 }, target, 200).here(start()).steps.at(-1)?.damage).toBeGreaterThan(0);
  });
  it("walks to the dummy when it is out of reach", () => {
    const sword = spellsOf(8).filter((s) => s.hits.length && s.range.max === 1 && !s.rangeBoost && !s.moves.length);
    const s = solver(sword, base, target, 200);
    expect(s.here(start()).steps).toEqual([]);
    expect(s.walking(start(), 6)).toMatchObject({ mp: 3 });
  });
  it("casts Weapon Skill before the weapon when it pays, never without a weapon", () => {
    const skill = spellsOf(11).filter((s) => s.id === 3506);
    const arm = weaponOf((items as unknown as Item[]).find((i) => i.n === "Chakrams d'Elil"))!;
    const names = (pool: SimSpell[]) => solver(pool, base, target, 200).here(start(go(1))).steps.map((x) => x.spell.id);
    expect(names([...skill, arm])).toEqual([3506, arm.id, arm.id]);
    expect(names(skill)).toEqual([]);
  });
  it("uses one lineage spell only", () => {
    const six = spellsOf(21).filter((s) => s.lineage);
    expect(solver(six, { ...base, ap: 12 }, target, 200).here(start(go(1))).steps).toHaveLength(1);
  });
});
