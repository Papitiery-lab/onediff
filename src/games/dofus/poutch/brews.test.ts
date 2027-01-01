import { describe, expect, it } from "vitest";
import { think } from "./brain";
import { ALCHEMY, brewsOf } from "./brews";
import { castIn, heroId, newDuel, refusalIn, spellIn, unitOf, unitsOf, walkIn, type Duel, type Hero } from "./duel";
import { at, dist, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";
import { steadyClock } from "./steady-clock";

steadyClock();

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet: Sheet = { ap: 12, mp: 5, range: 3, crit: 0, summons: 2, life: 4000, init: 100, atk: { chars: { ...five(0), fire: 700 }, power: 100, damage: 0, elementDamage: { ...five(0), fire: 60 }, critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, level: 200 }, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const A = at(3, 12);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const FIRE = ["Mot Tapageur", "Vacarme", "Mot Turbulent"];
const eni = (vials: boolean): Hero => ({ cls: "7", sheet, spells: spellsOf(7).filter((s) => FIRE.includes(s.name[0]) || (vials && s.id === ALCHEMY)) });
const iop: Hero = { cls: "8", sheet: { ...sheet, life: 9000 }, spells: spellsOf(8) };
const fight = (vials = true): Duel => { const d = newDuel({ heroes: [eni(vials), iop], cells: [A, by(4)], walls: new Set(), first: 0 }); return { ...d, turn: 6 }; };
/** Damage done by the turn the computer plays, everything it does being allowed. */
const dealt = (start: Duel) => {
  let d = start;
  for (const a of think(d, { ms: 700 })) {
    if ("walk" in a) { const w = walkIn(d, a.who, a.walk); expect(w).not.toBeNull(); d = w!.duel; continue; }
    const s = spellIn(d, a.who, a.spell)!;
    expect(refusalIn(d, a.who, s, a.aim)).toBeNull();
    d = castIn(d, a.who, s, a.aim, null).duel;
  }
  return 9000 - unitOf(d, heroId(1))!.hp;
};

describe("the vials as a weapon", () => {
  it("are laid where one blow catches the enemy and the vial", () => {
    const d = fight();
    const brews = brewsOf(d, unitOf(d, heroId(0))!);
    expect(brews.length).toBeGreaterThan(0);
    for (const b of brews) {
      let now = d;
      for (const c of b.lay) { expect(dist(c, by(4))).toBeLessThanOrEqual(2); now = castIn(now, heroId(0), spellIn(now, heroId(0), ALCHEMY)!, c, null).duel; }
      const before = unitOf(now, heroId(0))!.ap;
      const s = spellIn(now, heroId(0), b.spell)!;
      expect(refusalIn(now, heroId(0), s, b.aim)).toBeNull();
      const r = castIn(now, heroId(0), s, b.aim, null);
      expect(r.event.hurt.some((h) => h.id === heroId(1))).toBe(true);
      // The vial filled gives an AP back.
      expect(unitOf(r.duel, heroId(0))!.ap).toBe(before - s.ap + 1);
      expect(unitsOf(r.duel).filter((u) => u.mate).length).toBe(b.lay.length);
    }
  });
  it("are nothing to who has none", () => { const d = fight(false); expect(brewsOf(d, unitOf(d, heroId(0))!)).toEqual([]); });
  it("make the turn of the computer clearly stronger", () => { expect(dealt(fight())).toBeGreaterThan(dealt(fight(false)) * 1.15); });
});
