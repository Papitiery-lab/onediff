import { describe, expect, it } from "vitest";
import { castIn, costIn, newDuel, passTurn, refusalIn, unitOf, walkIn, type Duel, type Hero } from "./duel";
import { firesOf } from "./duel-bombs";
import { at } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";

const sheet: Sheet = { ap: 40, mp: 6, range: 6, crit: 0, summons: 1, life: 4000, init: 1000, atk: { chars: { neutral: 500, earth: 500, fire: 500, water: 500, air: 500 }, power: 100, damage: 0, elementDamage: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 50, level: 200 }, aid: NO_AID, res: { pct: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, flat: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, push: 0, crit: 0, melee: 0, ranged: 0 } } as Sheet;
const hero = (c: number): Hero => ({ cls: String(c), sheet, spells: spellsOf(c) });
const A = at(6, 10);
const by = (x: number, y = 0) => ({ x: A.x + x, y: A.y + y });
const own = spellsOf(13);
const spell = (id: number) => own.find((s) => s.id === id)!;
const FIRE = 13471;
const AIR = 13474;
const duel = (foe = by(3)) => newDuel({ heroes: [hero(13), hero(8)], cells: [A, foe], walls: new Set(), first: 0 });
/** The same turn again, as if it had cast nothing. */
const rested = (d: Duel): Duel => ({ ...d, players: d.players.map((p) => ({ ...p, casts: [], spent: { ap: 0, mp: 0 } })) });
const lay = (d: Duel, id: number, x: number, y = 0) => rested(castIn(d, 0, spell(id), by(x, y), null).duel);
const lost = (d: Duel, id: number) => { const u = unitOf(d, id)!; return 4000 - u.hp; };
const round = (d: Duel) => passTurn(passTurn(d).duel).duel;

describe("the bombs of a Roublard", () => {
  it("lays three at most, each one dearer than the last of its kind", () => {
    let d = duel(by(6));
    expect(costIn(d, unitOf(d, 0)!, spell(13444))).toBe(2);
    d = lay(d, 13444, 1);
    expect(d.players[0].mates).toHaveLength(1);
    const now = (x: Duel) => { const r = castIn(x, 0, spell(13444), by(0, 1), null); return r.event.ap; };
    expect(now(d)).toBe(3);
    d = lay(lay(d, FIRE, 0, 1), FIRE, 0, -1);
    expect(refusalIn(d, 0, spell(FIRE), by(-1))).toBe("bombs");
  });
  it("gets two Combos a turn, and all those that go off together add theirs", () => {
    const one = lay(duel(by(3)), FIRE, 1);
    const fresh = castIn(one, 0, spell(13470), by(1), null).duel;
    const later = castIn(rested(round(one)), 0, spell(13470), by(1), null).duel;
    // Combo I gives nothing, Combo III 40 %.
    expect(lost(later, -1) / lost(fresh, -1)).toBeCloseTo(1.4, 1);
    const two = castIn(rested(round(lay(one, FIRE, 1, 1))), 0, spell(13470), by(1), null).duel;
    expect(two.players[0].mates).toHaveLength(0);
    // One is two cells away, the other three: only the first one reaches the foe, with the Combo of both.
    expect(lost(two, -1) / lost(fresh, -1)).toBeCloseTo(1.8, 1);
  });
  it("does not go off when it is only destroyed, unless it has Poudre", () => {
    const d = lay(duel(by(2)), FIRE, 1);
    const weak = (x: Duel): Duel => ({ ...x, players: x.players.map((p) => ({ ...p, mates: p.mates.map((m) => ({ ...m, hp: 1 })) })) });
    const foe = { ...weak(d), playing: 1 } as Duel;
    const strike = foe.players[1].hero.spells.find((s) => refusalIn(foe, -1, s, by(1)) === null && castIn(foe, -1, s, by(1), null).duel.players[0].mates.length === 0)!;
    expect(lost(castIn(foe, -1, strike, by(1), null).duel, -1)).toBe(0);
    const powder = { ...weak(rested(castIn(d, 0, spell(13441), by(1), null).duel)), playing: 1 } as Duel;
    expect(lost(castIn(powder, -1, strike, by(1), null).duel, -1)).toBeGreaterThan(0);
  });
  it("throws a bomb on somebody", () => {
    const d = duel(by(3));
    const r = castIn(d, 0, spell(FIRE), by(3), null).duel;
    expect(r.players[0].mates).toHaveLength(0);
    expect(lost(r, -1)).toBeGreaterThan(0);
  });
  it("makes a wall between two of the same kind, which burns once a turn", () => {
    const same = lay(lay(duel(by(3, 1)), FIRE, 2, -1), FIRE, 2, 3);
    expect(firesOf(same)[0].cells).toHaveLength(3);
    expect(firesOf(lay(lay(duel(by(3, 1)), FIRE, 2, -1), AIR, 2, 3))).toHaveLength(0);
    const foe = passTurn(same).duel;
    const walked = walkIn(foe, -1, by(1, 1))!.duel;
    const once = lost(walked, -1);
    expect(once).toBeGreaterThan(0);
    expect(lost(walkIn(walked, -1, by(3, 1))!.duel, -1)).toBe(once);
    // Pulled through it on the turn of the Roublard: it burns twice as hard.
    const pulled = castIn(same, 0, spell(13477), by(3, 1), null);
    expect(pulled.event.notes.filter((n) => n.by === "glyph" && n.kind === "hurt")[0]?.n).toBeGreaterThan(once * 1.6);
  });
  it("burns whoever starts its turn in a wall, or is caught in a new one", () => {
    const d = lay(duel(by(2, 1)), FIRE, 2, -1);
    const caught = castIn(d, 0, spell(FIRE), by(2, 3), null).duel;
    expect(lost(caught, -1)).toBeGreaterThan(0);
    const next = passTurn(caught).duel;
    expect(lost(next, -1)).toBeGreaterThan(lost(caught, -1));
  });
});
