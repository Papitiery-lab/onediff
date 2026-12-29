import { describe, expect, it } from "vitest";
import type { Attacker } from "./damage";
import { castIn, endTurn, heroId, newDuel, refusalIn, roadsOf, unitAt, unitOf, walkIn, type Duel, type Hero } from "./duel";
import { at, key, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { partly, spellsOf } from "./spells";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
/** No characteristic nor bonus: a spell deals its base damage. */
const atk: Attacker = { chars: five(0), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, level: 200 };
const sheet: Sheet = { ap: 40, mp: 6, range: 10, crit: 0, summons: 3, life: 3000, init: 100, atk, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const [FECA, IOP, CRA] = [1, 8, 9];
/** The class goes by the name the site gives it, as in a real fight. */
const hero = (cls: number): Hero => ({ cls: { [FECA]: "feca", [IOP]: "iop", [CRA]: "cra" }[cls]!, sheet, spells: spellsOf(cls) });
const A = at(2, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
/** Seats: a Féca, a foe, an Iop of the same side, a second foe. */
const fight = (cells: Cell[], foe = CRA) => newDuel({ heroes: cells.map((_, i) => hero([FECA, foe, IOP, CRA][i])), cells, walls: new Set(), first: 0 });
const cast = (d: Duel, name: string, aim: Cell, seat = 0) => {
  const u = unitOf(d, heroId(seat))!;
  const s = u.spells.find((x) => x.name[0] === name)!;
  expect([name, refusalIn(d, u.id, s, aim)]).toEqual([name, null]);
  return castIn(d, u.id, s, aim, () => 0.5).duel;
};
const why = (d: Duel, name: string, aim: Cell) => refusalIn(d, 0, unitOf(d, 0)!.spells.find((x) => x.name[0] === name)!, aim);
const of = (d: Duel, seat: number) => unitOf(d, heroId(seat))!;
const lost = (d: Duel, seat: number) => 3000 - of(d, seat).hp;
const until = (d: Duel, seat: number) => { do d = endTurn(d); while (d.playing !== seat); return d; };
const lantern = (d: Duel) => d.players[0].mates.find((m) => m.creature.id === 7841);

describe("the spells of the Féca", () => {
  it("says none of them is left out", () => {
    expect(spellsOf(FECA).filter((s) => !s.common && partly(s)).map((s) => s.name[0])).toEqual([]);
  });
  it("lights the Lantern on a free cell only, one at a time", () => {
    for (const name of ["Vallée", "Terre Battue", "Verglas", "Vigie", "Défiance"]) {
      expect(lantern(cast(fight([A, by(3)]), name, by(2)))?.at).toEqual(by(2));
      const on = cast(fight([A, by(3)]), name, by(3));
      expect(lantern(on)).toBeUndefined();
      expect(on.grounds.length).toBeGreaterThan(0);
    }
    const again = cast(until(cast(fight([A, by(5)]), "Verglas", by(2)), 0), "Verglas", by(1, 2));
    expect(again.players[0].mates.map((m) => m.at)).toEqual([by(1, 2)]);
  });
  it("shields a friend with Barricade, and gives it MP when struck from afar", () => {
    const d = cast(fight([A, by(5), by(1)]), "Barricade", by(1));
    expect(of(d, 2).guard.melee).toBe(100);
    const hit = until(cast(until(d, 1), "Flèche Glacée", by(1), 1), 2);
    expect(of(hit, 2).mp).toBe(8);
  });
  it("gives power with Bastion to a friend struck from beside", () => {
    const d = cast(fight([A, by(2), by(1)], IOP), "Bastion", by(1));
    expect(of(cast(until(d, 1), "Pugilat", by(1), 1), 2).atk.power).toBe(200);
  });
  it("Ataraxie weakens the first blow alone", () => {
    const d = until(cast(fight([A, by(3)], IOP), "Ataraxie", A), 1);
    expect(of(d, 0).is.grounded).toBe(true);
    const once = cast(d, "Tempête de Puissance", A, 1);
    expect(lost(once, 0)).toBe(Math.floor(29 * 0.25));
    expect(of(once, 0).is.grounded).toBe(false);
    expect(lost(cast(once, "Tempête de Puissance", A, 1), 0)).toBe(Math.floor(29 * 0.25) + 29);
  });
  it("has 15 % of the element in its glyphs, and so has a friend under the Star", () => {
    let d = cast(fight([A, by(8), by(1)]), "Vallée", A);
    expect([of(d, 0).res.resistPct.water, of(d, 0).res.resistPct.fire, of(d, 2).res.resistPct.water]).toEqual([15, 0, 0]);
    d = cast(d, "Bouclier Féca", by(1));
    expect(of(d, 2).res.resistPct.water).toBe(15);
    expect(of(d, 2).res.taken).toBe(-30);
    expect(of({ ...d, grounds: [] }, 2).res.resistPct.water).toBe(0);
  });
  it("Bouclier Féca gives the Star to every friend standing in a glyph", () => {
    const d = cast(cast(fight([A, by(8), by(1)]), "Vallée", A), "Bouclier Féca", A);
    expect(of(d, 2).res.resistPct.water).toBe(15);
    expect(of(d, 2).res.taken).toBe(0);
  });
  it("Transhumance sets off the glyphs of the cell, once a turn", () => {
    let d = until(cast(fight([A, by(4), by(3, 1)]), "Vallée", by(4)), 0);
    const before = lost(d, 1);
    d = cast(d, "Transhumance", by(3));
    expect(lost(d, 1) - before).toBe(30);
    expect(of(d, 2).res.resistPct.water).toBe(15);
    expect(lost(cast(d, "Mise en Garde", by(3)), 1) - before).toBe(30);
  });
  it("sets off with Mise en Garde the glyphs that only help as well, and gives a characteristic for each armour", () => {
    const d = until(cast(fight([A, by(2), by(1)]), "Refuge", A), 0);
    const before = lost(d, 1);
    const r = cast(d, "Mise en Garde", A);
    // Refuge: 32 to 36 of earth, with the strength that has just come.
    expect(lost(r, 1) - before).toBe(34 * 3);
    expect([of(r, 0).atk.chars.earth, of(r, 0).atk.chars.fire]).toEqual([200, 0]);
  });
  it("Vigie lights up under the caster when an enemy is aimed at", () => {
    expect(cast(fight([A, by(4)]), "Vigie", by(4)).grounds.map((g) => g.at)).toEqual([A]);
    expect(cast(fight([A, by(4)]), "Vigie", by(3)).grounds.map((g) => g.at)).toEqual([by(3)]);
    expect(cast(fight([A, by(4), by(2)]), "Vigie", by(2)).grounds.map((g) => g.at)).toEqual([by(2)]);
  });
  it("Renfort lands beside the friend aimed at, never beside an enemy", () => {
    const d = fight([A, by(0, -4), by(5)]);
    expect(of(cast(d, "Renfort", by(5)), 0).at).toEqual(by(4));
    expect(why(d, "Renfort", by(0, -4))).toBe("noally");
  });
  it("Excursion swaps with a friend, there or coming", () => {
    const now = cast(fight([A, by(7), by(3)]), "Excursion", by(3));
    expect([of(now, 0).at, of(now, 2).at]).toEqual([by(3), A]);
    const later = until(cast(fight([A, by(7), by(4)]), "Excursion", by(3)), 2);
    const d = walkIn(later, heroId(2), by(3))!.duel;
    expect([of(d, 0).at, of(d, 2).at]).toEqual([by(3), A]);
  });
  it("Défiance gives 15 lock for each enemy beside", () => {
    const d = cast(fight([A, by(1), by(5), by(0, 1)]), "Défiance", A);
    const plain = of(fight([A, by(1)]), 0).aid.lock;
    expect(of(d, 0).aid.lock - plain).toBe(30);
    // The Lantern holds back too, with it.
    const lit = until(cast(fight([A, by(3), by(-1), by(9)]), "Défiance", by(2)), 1);
    expect(unitAt(lit, by(2))!.aid.lock).toBe(15);
    expect(roadsOf(lit, heroId(1)).size).toBeLessThan(roadsOf(until(fight([A, by(3), by(-1), by(9)]), 1), heroId(1)).size);
  });
  it("Égide takes the blows for the friends around it", () => {
    let d = cast(fight([A, by(5), by(1)], IOP), "Égide", by(1, 1));
    const aegis = () => d.players[0].mates.find((m) => m.creature.id === 5903)!;
    const full = aegis().hp;
    d = cast(until(d, 1), "Tempête de Puissance", by(1), 1);
    expect(lost(d, 2)).toBe(0);
    expect(full - aegis().hp).toBe(29);
    // Aimed at a friend: that friend takes them.
    d = cast(until(cast(fight([A, by(0, 5), by(1)], IOP), "Égide", by(1)), 1), "Tempête de Puissance", A, 1);
    expect([lost(d, 0), lost(d, 2)]).toEqual([0, 29]);
  });
  it("Barrière strikes the enemy who walks out of it, and no other", () => {
    const d = until(cast(fight([A, by(5), by(0, 2), by(6)]), "Barrière", by(5)), 1);
    expect(of(d, 1).is.grounded).toBe(true);
    expect(lost(walkIn(d, heroId(1), by(5, 2))!.duel, 1)).toBe(0);
    const out = walkIn(d, heroId(1), by(5, 4))!;
    expect(out.to).toEqual(by(5, 3));
    expect(lost(out.duel, 1)).toBe(4 * 22);
    expect(of(out.duel, 1).is.grounded).toBe(false);
    expect(out.duel.grounds).toHaveLength(0);
    expect(lost(walkIn(until(d, 3), heroId(3), by(6, 4))!.duel, 3)).toBe(0);
  });
  it("Barrière around a friend strikes the first enemy to come in, and helps against ranged blows", () => {
    const d = until(cast(fight([A, by(5)]), "Barrière", A), 1);
    expect(of(d, 0).guard.ranged).toBe(30);
    const r = walkIn(d, heroId(1), by(1))!;
    expect(key(r.to)).toBe(key(by(3)));
    expect(lost(r.duel, 1)).toBe(4 * 22);
    expect(r.duel.grounds).toHaveLength(0);
  });
});
