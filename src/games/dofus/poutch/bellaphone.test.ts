import { describe, expect, it } from "vitest";
import { castIn, newDuel, passTurn, refusalIn, unitOf, unitsOf, walkIn, type Duel, type Hero } from "./duel";
import { bellsOf, countOf, crowdIn } from "./duel-bells";
import { at } from "./grid";
import { gaps, SCRIPTED } from "./script";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";

const sheet: Sheet = { ap: 40, mp: 6, range: 2, crit: 0, summons: 6, life: 4000, init: 1000, atk: { chars: { neutral: 500, earth: 500, fire: 500, water: 500, air: 500 }, power: 100, damage: 0, elementDamage: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 50, level: 200 }, aid: NO_AID, res: { pct: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, flat: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, push: 0, crit: 0, melee: 0, ranged: 0 } } as Sheet;
const all = spellsOf(21);
const spell = (name: string) => all.find((s) => s.name[0] === name)!;
/** One lineage spell only, as in the game. */
const own = (great: string) => all.filter((s) => !s.lineage || s.name[0] === great);
const hero = (great: string): Hero => ({ cls: "21", sheet, spells: own(great) });
const other = (c: number): Hero => ({ cls: String(c), sheet, spells: spellsOf(c) });
const A = at(6, 10);
/** The board is wider on this side. */
const by = (x: number, y = 0) => ({ x: A.x - x, y: A.y + y });
const duel = (great: string, foe = by(4)): Duel => ({ ...newDuel({ heroes: [hero(great), other(8)], cells: [A, foe], walls: new Set(), first: 0 }), turn: 3 });
const go = (d: Duel, name: string, c = A) => castIn(d, 0, spell(name), c, null).duel;
const size = (d: Duel) => bellsOf(d)[0]?.size;

describe("the Bellaura of a Bellaphone", () => {
  it("comes with its lineage spell, two cells wide, and changes who stands in it", () => {
    const d = duel("Creuset Écarlate");
    expect(bellsOf(d)).toMatchObject([{ id: 14, who: 0, size: 2 }]);
    expect(unitOf(d, 0)!.atk.power).toBe(180);
    expect(crowdIn(d, 0)).toEqual({ friends: 1, foes: 0, all: 1 });
    // The other one walks in: it is counted, and out again.
    const near = walkIn({ ...d, playing: 1 }, -1, by(2), null)!.duel;
    expect(crowdIn(near, 0).foes).toBe(1);
    expect(countOf(near, 0, 33278)).toBe(1);
    expect(unitOf(near, -1)!.is).toBeDefined();
    expect(near.active.some((a) => a.who === -1 && a.spell === 33272)).toBe(true);
    const far = walkIn(near, -1, by(4), null)!.duel;
    expect(countOf(far, 0, 33278)).toBe(0);
    expect(far.active.some((a) => a.who === -1 && a.spell === 33272)).toBe(false);
  });
  it("grows and shrinks with its spells, and comes back to two cells", () => {
    const d = duel("Creuset Écarlate");
    const big = go(d, "Ziggourat");
    expect(size(big)).toBe(3);
    expect(refusalIn(big, 0, spell("Recueillement"), A)).toBeNull();
    expect(size(go(big, "Recueillement"))).toBe(2);
    expect(size(passTurn(passTurn(big, null).duel, null).duel)).toBe(2);
    const whole = go(d, "Extension du Territoire");
    expect(size(whole)).toBe(4);
    expect(crowdIn(whole, 0).foes).toBe(1);
    expect(size(passTurn(passTurn(whole, null).duel, null).duel)).toBe(2);
  });
  it("makes some spells cheaper or longer by its size", () => {
    const d = duel("Creuset Écarlate");
    const small = go(d, "Recueillement");
    expect(size(small)).toBe(1);
    const spent = (x: Duel) => unitOf(x, 0)!.ap - unitOf(go(x, "Ziggourat"), 0)!.ap;
    expect([spent(small), spent(d), spent(go(d, "Expiration"))]).toEqual([2, 3, 4]);
    expect([refusalIn(d, 0, spell("Plongeon"), by(3)), refusalIn(go(d, "Expiration"), 0, spell("Plongeon"), by(3))]).toEqual(["range", null]);
  });
  it("goes to somebody else for one turn", () => {
    const d = go(duel("Creuset Écarlate", by(2)), "Discorde", by(2));
    expect(bellsOf(d)).toMatchObject([{ who: -1 }]);
    expect(unitOf(d, 0)!.at).toEqual(by(-2));
    expect(unitOf(d, 0)!.atk.power).toBe(100);
    const back = passTurn(passTurn(d, null).duel, null).duel;
    expect(bellsOf(back)).toMatchObject([{ who: 0 }]);
    expect(unitOf(back, 0)!.atk.power).toBe(180);
  });
  it("strikes who leaves it with Royaume des Ombres, who comes in with Tour d'Ivoire", () => {
    const dark = go(duel("Royaume des Ombres", by(2)), "Royaume des Ombres");
    const out = walkIn({ ...dark, playing: 1 }, -1, by(4), null)!;
    expect(unitOf(out.duel, -1)!.hp).toBeLessThan(unitOf(dark, -1)!.hp);
    const tower = go(duel("Tour d'Ivoire", by(4)), "Tour d'Ivoire");
    const into = walkIn({ ...tower, playing: 1 }, -1, by(2), null)!;
    expect(unitOf(into.duel, -1)!.hp).toBeLessThan(unitOf(tower, -1)!.hp);
  });
  it("pushes back whoever comes in, with Aubade", () => {
    const d = go(duel("Creuset Écarlate", by(4)), "Aubade");
    expect(unitOf(walkIn({ ...d, playing: 1 }, -1, by(2), null)!.duel, -1)!.at).toEqual(by(4));
    // Those already there stay.
    expect(unitOf(go(duel("Creuset Écarlate", by(2)), "Aubade"), -1)!.at).toEqual(by(2));
  });
  it("makes its target follow it with Sérénade", () => {
    const d = go(duel("Creuset Écarlate"), "Sérénade", by(4));
    expect(unitOf(d, -1)!.at).toEqual(by(1));
    const on = walkIn(d, 0, by(-2), null)!.duel;
    expect(unitOf(on, -1)!.at).toEqual(by(-1));
  });
  it("stands its pillars beside everybody in it", () => {
    const d = go(duel("Piliers de la Terre", by(2)), "Piliers de la Terre");
    expect(unitsOf(d).filter((x) => x.mate).length).toBeGreaterThan(5);
    const next = passTurn(passTurn(d, null).duel, null).duel;
    expect(unitsOf(next).filter((x) => x.mate)).toHaveLength(0);
    expect(unitOf(next, -1)!.hp).toBeGreaterThan(0);
  });
});

it("plays every line of every spell of the classes played line by line", () => {
  for (const c of SCRIPTED) for (const s of spellsOf(c)) expect([s.name[0], gaps(s.id)]).toEqual([s.name[0], []]);
});
