import { expect, it } from "vitest";
import { think } from "./brain";
import { castIn, endTurn, heroId, newDuel, refusalIn, spellIn, unitOf, walkIn, type Duel, type Hero } from "./duel";
import { at, dist } from "./grid";
import { outside, planOf } from "./plans";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";
import { steadyClock } from "./steady-clock";

steadyClock();

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet: Sheet = { ap: 11, mp: 5, range: 3, crit: 0, summons: 4, life: 5000, init: 100, atk: { chars: five(500), power: 100, damage: 10, elementDamage: five(20), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200 }, res: { pct: five(10), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const hero = (cls: number, p: Partial<Sheet> = {}): Hero => ({ cls: String(cls), sheet: { ...sheet, ...p }, spells: spellsOf(cls) });
const CLASSES = [...Array.from({ length: 18 }, (_, i) => i + 1), 20, 21];

it("has a plan for each class, with spells of that class only", () => {
  for (const c of CLASSES) {
    const plan = planOf(String(c))!;
    const names = new Set(spellsOf(c).filter((s) => !s.common).map((s) => s.name[0]));
    expect([c, [...plan.open, ...plan.guard, ...plan.keep].filter((n) => !names.has(n))]).toEqual([c, []]);
    expect(plan.near[0]).toBeLessThanOrEqual(plan.near[1]);
  }
});
it("counts the cells missing to be where the plan wants", () => expect([1, 4, 7, 9].map((n) => outside([4, 7], n))).toEqual([3, 0, 0, 2]));

/** How far a class ends its turns from an enemy who only stands there. */
const kept = (cls: number) => {
  let d: Duel = newDuel({ heroes: [hero(cls), hero(8, { life: 30000 })], cells: [at(3, 10), at(8, 12)], walls: new Set(), first: 0 });
  let n = 0;
  for (let i = 0; i < 4; i++) {
    for (const a of think(d, { ms: 250 })) {
      if (!unitOf(d, a.who)) continue;
      if ("walk" in a) { d = walkIn(d, a.who, a.walk)?.duel ?? d; continue; }
      const s = spellIn(d, a.who, a.spell)!;
      if (refusalIn(d, a.who, s, a.aim) === null) d = castIn(d, a.who, s, a.aim, null).duel;
    }
    if (i) n += dist(unitOf(d, heroId(0))!.at, unitOf(d, heroId(1))!.at) / 3;
    d = endTurn(endTurn(d));
  }
  return n;
};
it("keeps a Crâ away, and brings a Sacrieur and a Iop to contact", () => {
  const [cra, sacrieur, iop] = [kept(9), kept(11), kept(8)];
  expect(cra).toBeGreaterThan(5);
  expect(sacrieur).toBeLessThan(3);
  expect(iop).toBeLessThan(4);
}, 30000);
