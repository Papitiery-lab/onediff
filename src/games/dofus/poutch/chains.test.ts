import { describe, expect, it } from "vitest";
import { think, type Act } from "./brain";
import { chainsOf, type Chain } from "./chains";
import { castIn, heroId, newDuel, refusalIn, spellIn, unitOf, walkIn, type Duel, type Hero } from "./duel";
import { at, key, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";
import { steadyClock } from "./steady-clock";

steadyClock();

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet: Sheet = { ap: 12, mp: 6, range: 0, crit: 0, summons: 1, life: 6000, init: 100, atk: { chars: five(80), power: 300, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 500, level: 200 }, res: { pct: five(20), flat: five(0), push: 50, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const IOP = spellsOf(8);
const PUSHES = ["Intimidation", "Violence", "Coup pour Coup", "Souffle"];
const A = at(3, 12);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const hero = (names: string[]): Hero => ({ cls: "iop", sheet, spells: IOP.filter((s) => names.includes(s.name[0])) });
const fight = (to: Cell, walls: Cell[], names = PUSHES) => newDuel({ heroes: [hero(names), { ...hero(names), sheet: { ...sheet, life: 20000 } }], cells: [A, to], walls: new Set(walls.map(key)), first: 0 });

/** Plays a turn for real, everything allowed; returns the damage of the pushes. */
function played(start: Duel, acts: Act[]) {
  let d = start, pushed = 0;
  for (const a of acts) {
    if ("walk" in a) { const w = walkIn(d, a.who, a.walk); expect(w).not.toBeNull(); d = w!.duel; continue; }
    const s = spellIn(d, a.who, a.spell)!;
    expect([s.name[0], refusalIn(d, a.who, s, a.aim)]).toEqual([s.name[0], null]);
    const r = castIn(d, a.who, s, a.aim, null);
    pushed += r.event.hurt.reduce((n, h) => n + h.push, 0);
    d = r.duel;
  }
  return { d, pushed };
}
const acts = (c: Chain): Act[] => c.links.map((l) => ({ who: 0, ...l }));
const best = (d: Duel) => chainsOf(d, unitOf(d, heroId(0))!)[0];

describe("several pushes in one turn", () => {
  it("throws the enemy against the wall first, then keeps pushing it there", () => {
    const d = fight(by(2), [by(5)]);
    const chain = best(d);
    const { d: end, pushed } = played(d, acts(chain));
    expect(unitOf(end, heroId(1))!.at).toEqual(by(4));
    // One Violence with all its cells lost is worth about 580.
    expect(pushed).toBeGreaterThan(1500);
    expect(chain.links.filter((l) => "spell" in l).length).toBeGreaterThanOrEqual(4);
  });
  it("promises what the fight then gives", () => {
    const d = fight(by(1), [by(3)], ["Violence", "Coup pour Coup"]);
    const chain = best(d);
    expect(played(d, acts(chain)).pushed).toBeCloseTo(chain.worth, -1);
  });
  it("walks round the enemy to have the wall behind it", () => {
    const d = fight(by(1), [by(1, 1)], ["Intimidation"]);
    const chain = best(d);
    expect(chain.links[0]).toHaveProperty("walk");
    expect(played(d, acts(chain)).pushed).toBeGreaterThan(300);
  });
  it("finds nothing against someone who cannot be moved, or out of reach", () => {
    const d = fight(by(1), [by(2)]);
    for (const stat of ["rooted", "steady"] as const) expect(chainsOf({ ...d, active: [{ who: heroId(1), seat: 1, stat, value: 1, turns: 2, wait: 0, spell: 1, n: 0 }] }, unitOf(d, heroId(0))!)).toEqual([]);
    const far = fight(at(3, 24), [], ["Intimidation", "Violence"]);
    expect(chainsOf(far, unitOf(far, heroId(0))!)).toEqual([]);
  });
  it("makes the computer chain its pushes, even with little time to think", () => {
    const d = fight(by(2), [by(5)], IOP.map((s) => s.name[0]));
    expect(played(d, think(d, { ms: 120 })).pushed).toBeGreaterThan(1500);
  });
});
