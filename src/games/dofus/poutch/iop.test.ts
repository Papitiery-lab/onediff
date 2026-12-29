import { describe, expect, it } from "vitest";
import type { Attacker } from "./damage";
import { castIn, endTurn, heroId, newDuel, strikeIn, unitOf, walkIn, type Duel, type Hero } from "./duel";
import { at, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { partly, spellsOf } from "./spells";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
/** No characteristic nor bonus: a spell deals its base damage. */
const atk: Attacker = { chars: five(0), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, level: 200 };
const sheet: Sheet = { ap: 40, mp: 6, range: 10, crit: 0, summons: 3, life: 3000, init: 100, atk, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const hero = (cls = 8): Hero => ({ cls: String(cls), sheet, spells: spellsOf(cls) });
const A = at(2, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
/** Seats: the caster, a foe, a teammate, a second foe. */
const fight = (...cells: Cell[]) => newDuel({ heroes: cells.map(() => hero()), cells, walls: new Set(), first: 0 });
const spell = (name: string) => spellsOf(8).find((s) => s.name[0] === name)!;
const cast = (d: Duel, name: string, aim: Cell, seat = 0) => castIn(d, heroId(seat), spell(name), aim, () => 0.5).duel;
const hp = (d: Duel, seat: number) => unitOf(d, heroId(seat))!.hp;
const where = (d: Duel, seat: number) => unitOf(d, heroId(seat))!.at;
/** The next turn of the caster, everybody else passing. */
const round = (d: Duel) => { do d = endTurn(d); while (d.playing !== 0); return d; };
const until = (d: Duel, seat: number) => { while (d.playing !== seat) d = endTurn(d); return d; };

describe("the spells of the Iop that remember", () => {
  it("says none of them is left out", () => {
    expect(spellsOf(8).filter((s) => !s.common && partly(s)).map((s) => s.name[0])).toEqual([]);
  });
  it("Épée du Jugement gives twice the shield on a condemned target, whose second blow starts over", () => {
    let d = cast(fight(A, by(1)), "Épée du Jugement", by(1));
    expect(unitOf(d, 0)!.shield).toBe(200);
    d = cast(round(d), "Épée du Jugement", by(1));
    expect(unitOf(d, 0)!.shield).toBe(400);
    const life = hp(d, 1);
    d = round(d);
    expect(hp(d, 1)).toBe(life);
    d = round(d);
    expect(hp(d, 1)).toBe(life - 50);
  });
  it("Agitation gives power for each MP used", () => {
    const d = cast(fight(A, by(8)), "Agitation", A);
    const walked = walkIn(d, 0, by(0, 2))!.duel;
    expect(unitOf(walked, 0)!.atk.power).toBe(40);
    expect(unitOf(walkIn(walked, 0, by(0, 3))!.duel, 0)!.atk.power).toBe(60);
    expect(unitOf(round(walked), 0)!.atk.power).toBe(0);
  });
  it("Sentence strikes the enemies around its target at the end of its turn, not the target", () => {
    // The caster stands beside too, and is spared.
    let d = cast(fight(A, by(1), by(0, 9), by(3)), "Sentence", by(1));
    const life = hp(d, 1);
    expect(hp(d, 3)).toBe(3000);
    d = endTurn(until(d, 1));
    expect([hp(d, 0), hp(d, 1), hp(d, 3)]).toEqual([3000, life, 2972]);
    expect(hp(round(round(d)), 3)).toBe(2972);
  });
  it("Tempête de Puissance strikes its first target again when aimed at another, harder after two casts", () => {
    const start = fight(A, by(3), by(0, 9), by(5));
    const once = cast(start, "Tempête de Puissance", by(3));
    expect(3000 - hp(once, 1)).toBe(29);
    const both = cast(once, "Tempête de Puissance", by(5));
    expect([3000 - hp(both, 1), 3000 - hp(both, 3)]).toEqual([58, 29]);
    const twice = cast(cast(once, "Tempête de Puissance", by(3)), "Tempête de Puissance", by(5));
    expect(3000 - hp(twice, 1)).toBe(29 * 2 + 40);
    // The first is done with: only the second pays for the next one.
    expect(hp(cast(both, "Tempête de Puissance", by(3)), 1)).toBe(hp(both, 1) - 29);
  });
  it("Pugilat gains 18 base damage for each cast of the turn", () => {
    let d = fight(A, by(1));
    const at1 = () => strikeIn(d, unitOf(d, 0)!, spell("Pugilat"), by(1)).hits[0].normal!.min;
    const seen = [at1()];
    d = cast(d, "Pugilat", by(1)); seen.push(at1());
    d = cast(d, "Pugilat", by(1)); seen.push(at1());
    d = round(d); seen.push(at1());
    expect(seen).toEqual([9, 27, 45, 9]);
  });
  it("Fureur gains 20 base damage a cast, 40 at most, and loses them one by one", () => {
    let d = fight(A, by(1));
    const min = () => strikeIn(d, unitOf(d, 0)!, spell("Fureur"), by(1)).hits[0].normal!.min;
    const seen = [min()];
    for (let i = 0; i < 3; i++) { d = round(cast(d, "Fureur", by(1))); seen.push(min()); }
    for (let i = 0; i < 3; i++) { d = round(d); seen.push(min()); }
    expect(seen).toEqual([28, 48, 68, 68, 48, 28, 28]);
  });
  it("Massacre sends a share of the damage to the enemies around its target", () => {
    const d = cast(fight(A, by(2), by(0, 9), by(3)), "Massacre", by(2));
    const struck = cast(d, "Tempête de Puissance", by(2));
    const n = 3000 - hp(struck, 1);
    expect(n).toBe(Math.floor(29 * 1.15));
    expect(3000 - hp(struck, 3)).toBe(Math.floor(n * 0.3));
    expect(hp(struck, 0)).toBe(3000);
  });
  it("Friction pulls an enemy to whoever strikes it", () => {
    const d = cast(fight(A, by(6)), "Friction", by(6));
    expect(where(d, 1)).toEqual(by(4));
    expect(where(cast(d, "Tempête de Puissance", by(4)), 1)).toEqual(by(2));
  });
  it("Friction pulls the attackers of a friend to it", () => {
    const d = until(cast(fight(A, by(6)), "Friction", A), 1);
    expect(where(cast(d, "Tempête de Puissance", A, 1), 1)).toEqual(by(4));
    expect(where(cast(d, "Tempête de Puissance", A, 1), 0)).toEqual(A);
  });
});
