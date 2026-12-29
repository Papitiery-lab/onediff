import { describe, expect, it } from "vitest";
import { castIn, newDuel, passTurn, refusalIn, unitOf, walkIn, type Duel, type Hero } from "./duel";
import { wayFrom } from "./duel-portals";
import { at } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";

const sheet: Sheet = { ap: 40, mp: 6, range: 2, crit: 0, summons: 6, life: 4000, init: 1000, atk: { chars: { neutral: 500, earth: 500, fire: 500, water: 500, air: 500 }, power: 100, damage: 0, elementDamage: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 50, level: 200 }, aid: NO_AID, res: { pct: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, flat: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, push: 0, crit: 0, melee: 0, ranged: 0 } } as Sheet;
const hero = (c: number): Hero => ({ cls: String(c), sheet, spells: spellsOf(c) });
const A = at(6, 10);
const by = (x: number, y = 0) => ({ x: A.x + x, y: A.y + y });
const own = spellsOf(16);
const spell = (name: string) => own.find((s) => s.name[0] === name)!;
const duel = (foe = by(6)) => ({ ...newDuel({ heroes: [hero(16), hero(8)], cells: [A, foe], walls: new Set(), first: 0 }), turn: 3 });
const rested = (d: Duel): Duel => ({ ...d, players: d.players.map((p) => ({ ...p, casts: [], spent: { ap: 0, mp: 0 } })) });
const lay = (d: Duel, x: number, y = 0) => rested(castIn(d, 0, spell("Portail"), by(x, y), null).duel);
const lost = (d: Duel, id: number) => { const u = unitOf(d, id)!; return 4000 - u.hp; };

describe("the portals of an Eliotrope", () => {
  it("goes from each one to the closest, and out of the last", () => {
    const d = lay(lay(lay(duel(), 1), 1, 4), 1, 2);
    expect(wayFrom(d, by(1))).toEqual({ out: by(1, 4), bonus: 8 });
    expect(wayFrom(lay(duel(), 1), by(1))).toBeNull();
    // A fifth one takes the place of the first.
    expect(lay(lay(d, 2, 1), 2, 3).portals).toHaveLength(4);
    expect(refusalIn(d, 0, spell("Portail"), by(1))).toBe("trapped");
  });
  it("throws a spell beyond the last one, stronger, and grows its final damage", () => {
    const d = lay(lay(duel(by(4, 3)), 1), 3, 3);
    const s = spell("Outrage");
    const r = castIn(d, 0, s, by(1), null).duel;
    const plain = castIn(duel(by(4)), 0, s, by(4), null).duel;
    // 5 cells between the portals: +10 %. It gave its caster +2 % for the next ones, and 1 range.
    expect(lost(r, -1) / lost(plain, -1)).toBeCloseTo(1.1 * 1.02, 1);
    expect(unitOf(r, 0)!.range).toBe(3);
    expect(unitOf(plain, 0)!.range).toBe(2);
    expect(unitOf(r, 0)!.atk.finalPct).toBe(2);
  });
  it("lets somebody through, who closes the way out by standing on it", () => {
    const d = lay(lay(duel(), 1), 3, 3);
    const r = walkIn(d, 0, by(1))!.duel;
    expect(unitOf(r, 0)!.at).toEqual(by(3, 3));
    expect(wayFrom(r, by(1))).toBeNull();
  });
  it("is shut by Neutral until its next turn", () => {
    const d = castIn(lay(lay(duel(), 1), 3, 3), 0, spell("Neutral"), by(1), null).duel;
    expect(wayFrom(d, by(1))).toBeNull();
    expect(wayFrom(passTurn(passTurn(d).duel).duel, by(1))).not.toBeNull();
  });
  it("swaps with Stupeur, and leaves a portal on both cells", () => {
    const d = castIn(duel(by(3)), 0, spell("Exil"), by(3), null).duel;
    expect(d.portals).toHaveLength(1);
    const two = castIn(lay(duel(by(3)), 1, 4), 0, spell("Exil"), by(3), null).duel;
    expect(unitOf(two, -1)!.at).toEqual(by(1, 4));
  });
});
