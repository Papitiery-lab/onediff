import { describe, expect, it } from "vitest";
import { castIn, heroId, newDuel, strikeIn, unitOf, type Duel, type Hero } from "./duel";
import { at, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { creatureSpellsOf, spellsOf } from "./spells";
import { creatureOf, type Ally } from "./summons";

/** What a creature does with its spells, worked out by hand from the game data (DofusDB, `bonusCharacteristics` and the ranks of its spells). */
const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet: Sheet = { ap: 12, mp: 6, range: 2, crit: 30, summons: 4, life: 4000, init: 0, atk: { chars: five(600), power: 200, damage: 20, elementDamage: five(40), critDamage: 60, spellPct: 25, weaponPct: 0, meleePct: 20, rangedPct: 20, level: 200 }, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const hero = (cls: string, id: number): Hero => ({ cls, sheet, spells: spellsOf(id) });
const DOLL = 5898;
const [A, B, C]: Cell[] = [at(2, 10), { x: at(2, 10).x + 3, y: at(2, 10).y }, { x: at(2, 10).x + 2, y: at(2, 10).y }];
const withMate = (id: number, rank = 3): Duel => {
  const d = newDuel({ heroes: [hero("osamodas", 2), hero("iop", 8)], cells: [A, B], walls: new Set(), first: 0 });
  const creature = creatureOf(id, rank)!;
  const mate = { n: 1, at: C, before: null, creature, spell: 0, born: 0, bonus: [], spent: { ap: 0, mp: 0 }, leaves: null, then: null, under: null, hp: 999, max: 999, casts: [] } as unknown as Ally & { hp: number; max: number; casts: [] };
  return { ...d, last: 1, players: [{ ...d.players[0], mates: [mate] }, d.players[1]] } as Duel;
};
const hitOf = (id: number, spell: string, rank = 3) => {
  const d = withMate(id, rank);
  const s = creatureSpellsOf(creatureOf(id, rank)!.spells).find((x) => x.name[0] === spell)!;
  return { d, s, u: unitOf(d, 1)!, h: strikeIn(d, unitOf(d, 1)!, s, B).hits.find((x) => x.id === heroId(1))! };
};
describe("the blows of the summons", () => {
  it("gives a Dragoune half of its summoner's Intelligence, Power, damage, critical chance and critical damage, and none of its % damage", () => {
    const { u, h } = hitOf(8076, "Dracorage");
    expect([u.crit, u.atk.chars.fire, u.atk.power, u.atk.damage, u.atk.elementDamage.fire, u.atk.critDamage]).toEqual([15, 300, 100, 10, 20, 30]);
    // 25 to 28 x (1 + 400 / 100) + 30; critical: 30 to 34 x 5 + 30 + 30.
    expect([h.normal!.min, h.normal!.max, h.hard!.min, h.hard!.max]).toEqual([155, 170, 210, 230]);
  });
  it("gives a doll its own characteristics, nothing of its summoner's", () => {
    const { u, h } = hitOf(DOLL, "Explosion Ouatée", 6);
    expect([u.crit, u.atk.power, u.atk.damage, u.atk.critDamage]).toEqual([0, 0, 0, 0]);
    expect(u.atk.chars.water).toBeGreaterThan(200);
    // One cell from the centre: 10 % less.
    expect(h.normal!.avg).toBe(Math.floor(Math.floor(30 * (1 + u.atk.chars.water / 100)) * 0.9));
  });
  it("strikes critically at the rate of its spell and its share of its summoner's chance", () => {
    const { d, s } = hitOf(8076, "Dracorage");
    const crits = (at: number) => castIn(d, 1, s, B, () => at).event.crit;
    // 10 % of the spell + 15 % of the creature.
    expect([crits(0.24), crits(0.26)]).toEqual([true, false]);
  });
});
