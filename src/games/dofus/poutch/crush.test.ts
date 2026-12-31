import { describe, expect, it } from "vitest";
import { pushHit } from "./damage";
import { castIn, heroId, newDuel, strikeIn, unitOf, type Hero } from "./duel";
import { at, key, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet: Sheet = { ap: 11, mp: 5, range: 2, crit: 0, summons: 1, life: 4500, init: 100, atk: { chars: five(0), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 400, level: 200 }, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const A = at(3, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const NONE = { resistPct: five(0), resistFlat: five(0), resistPush: 0 };
const full = (cells: number) => pushHit(cells, sheet.atk, NONE);
/** Seats: 0 the caster, 1 and 3 across, 2 beside the caster. */
const fight = (cls: string, id: number, cells: Cell[], walls: Cell[] = []) => {
  const hero: Hero = { cls, sheet, spells: spellsOf(id) };
  return newDuel({ heroes: cells.map(() => hero), cells, walls: new Set(walls.map(key)), first: 0 });
};
const pushes = (d: ReturnType<typeof fight>, name: string, aim: Cell) => {
  const s = unitOf(d, 0)!.spells.find((x) => x.name[0] === name)!;
  const r = castIn(d, 0, s, aim, () => 0.5);
  const seen = strikeIn(d, unitOf(d, 0)!, s, aim);
  return { got: (seat: number) => r.event.hurt.find((h) => h.id === heroId(seat))?.push ?? 0, told: (seat: number) => seen.hits.find((h) => h.id === heroId(seat))?.push ?? 0, lost: (seat: number) => 4500 - unitOf(r.duel, heroId(seat))!.hp };
};

describe("somebody thrown against somebody", () => {
  it.each([["iop", 8, "Libération", 4, A], ["eniripsa", 7, "Mot de Frayeur", 1, by(1)]] as const)("%s %s %s: who stops the push takes half of it", (cls, id, name, cells, aim) => {
    const r = pushes(fight(cls, id, [A, by(1), by(0, 5), by(2)]), name, aim);
    expect([r.got(1), r.got(3)]).toEqual([full(cells), full(cells / 2)]);
    expect([r.told(1), r.told(3)]).toEqual([full(cells), full(cells / 2)]);
    expect([r.lost(1), r.lost(3)]).toEqual([full(cells), full(cells / 2)]);
  });
  it("shares it again behind, friends included", () => {
    const r = pushes(fight("iop", 8, [A, by(1), by(2), by(3)]), "Libération", A);
    expect([r.lost(1), r.lost(2), r.lost(3)]).toEqual([full(4), full(2), full(1)]);
  });
  it("counts the cells left only, and nothing for who stands apart", () => {
    const r = pushes(fight("iop", 8, [A, by(1), by(0, 5), by(4)]), "Libération", A);
    expect([r.lost(1), r.lost(3)]).toEqual([full(2), full(1)]);
    expect(pushes(fight("iop", 8, [A, by(1), by(0, 5), by(6)]), "Libération", A).lost(3)).toBe(0);
  });
  it("hurts a friend thrown against a wall", () => {
    expect(pushes(fight("iop", 8, [A, by(5), by(1), by(5, 2)], [by(2)]), "Libération", A).lost(2)).toBe(full(4));
  });
  it("Souffle throws those around the aimed cell, half of it on who stands behind", () => {
    const r = pushes(fight("iop", 8, [A, by(3), by(0, 5), by(4)]), "Souffle", by(2));
    expect([r.got(1), r.got(3)]).toEqual([full(1), full(0.5)]);
  });
});
