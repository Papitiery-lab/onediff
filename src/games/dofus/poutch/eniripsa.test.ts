import { describe, expect, it } from "vitest";
import type { Attacker } from "./damage";
import { castIn, heroId, newDuel, strikeIn, unitOf, unitsOf, type Duel, type Hero, type Unit } from "./duel";
import { at, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import items from "../data/items.json";
import { hasWorn } from "./duel-worn";
import { spellsOf } from "./spells";

const ITEMS = (items as unknown as { i: number }[]).map((x) => x.i);

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const atk: Attacker = { chars: five(0), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, level: 200 };
const sheet: Sheet = { ap: 40, mp: 6, range: 10, crit: 0, summons: 3, life: 3000, init: 100, atk, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const hero = (cls: number): Hero => ({ cls: String(cls), sheet, spells: spellsOf(cls) });
const A = at(4, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const VIAL = by(2, 1);
const FULL_OF_FIRE = 4172;

/** An Eniripsa and its Iop against two Iops, everybody at half life, the best ranks open. */
const fight = (): Duel => { const d = newDuel({ heroes: [hero(7), hero(8), hero(8), hero(8)], cells: [A, by(3), by(0, 2), by(6)], walls: new Set(), first: 0 }); return { ...d, turn: 8, players: d.players.map((p) => ({ ...p, hp: 1500 })) }; };
const of = (d: Duel, seat: number) => unitOf(d, heroId(seat))!;
const cast = (d: Duel, name: string, aim: Cell, seat = 0) => { const me: Duel = { ...d, playing: seat }; return castIn(me, heroId(seat), of(d, seat).spells.find((s) => s.name[0] === name)!, aim, () => 0.5).duel; };
const vial = (d: Duel): Unit | undefined => unitsOf(d).find((u) => u.mate?.creature.name[0] === "Fiole Alchimique");
const holds = (d: Duel, state: number) => d.active.some((a) => a.who === vial(d)?.id && a.mark === state);
const intel = (d: Duel, seat: number) => d.active.filter((a) => a.who === heroId(seat) && a.stat === "int").reduce((n, a) => n + a.value, 0);
const full = () => cast(cast(fight(), "Mot Alchimique", VIAL), "Vacarme", VIAL);

describe("the vials of the Eniripsa", () => {
  it("are filled by a spell of an element", () => {
    const d = cast(fight(), "Mot Alchimique", VIAL);
    expect(vial(d)!.hp).toBe(525);
    expect(holds(d, FULL_OF_FIRE)).toBe(false);
    expect(holds(cast(d, "Vacarme", VIAL), FULL_OF_FIRE)).toBe(true);
  });
  it("heal and strengthen the Iop of the team that strikes them, and are empty again", () => {
    const d = cast(full(), "Tempête de Puissance", VIAL, 2);
    expect(of(d, 2).hp).toBeGreaterThan(1500);
    expect(intel(d, 2)).toBe(150);
    expect(intel(d, 0)).toBe(0);
    expect(holds(d, FULL_OF_FIRE)).toBe(false);
    expect(vial(d)!.hp).toBeLessThan(525);
  });
  it("keep their gift when the gear of the Eniripsa plays its part in between", () => {
    // Dofus Pourpre and the like: each blow piles up a bonus, which must leave what the vial waits for alone.
    const worn = ITEMS.filter((i) => hasWorn([i]));
    expect(worn.length).toBeGreaterThan(20);
    for (const i of worn) {
      const start = full();
      const d = cast({ ...start, players: start.players.map((p, n) => (n ? p : { ...p, hero: { ...p.hero, worn: [i] } })) }, "Mot Tapageur", by(3));
      const waiting = (x: Duel) => x.active.filter((a) => a.who === vial(x)?.id && a.stat === "hook").length;
      expect([i, waiting(d)]).toEqual([i, waiting(start)]);
    }
  });
  it("burst when the same element comes again, and no heal of that spell brings them back", () => {
    // Mot Tapageur heals the friends of its zone, the vial among them.
    const once = cast(cast(fight(), "Mot Alchimique", VIAL), "Mot Tapageur", by(2));
    expect(holds(once, FULL_OF_FIRE)).toBe(true);
    const lost = (d: Duel) => 1500 - of(d, 1).hp;
    const again = cast(once, "Mot Tapageur", by(2));
    expect(vial(again)).toBeUndefined();
    const plain = cast(cast(fight(), "Mot Tapageur", by(2)), "Mot Tapageur", by(2));
    expect(lost(again)).toBeGreaterThan(lost(plain));
  });
  it("give nothing to the enemy that strikes them", () => {
    const d = cast(full(), "Tempête de Puissance", VIAL, 1);
    expect([of(d, 1).hp, intel(d, 1)]).toEqual([1500, 0]);
    expect(holds(d, FULL_OF_FIRE)).toBe(true);
  });
  it("give what they hold to the Eniripsa that takes it back", () => {
    const d = cast(full(), "Mot Alchimique", VIAL);
    expect(of(d, 0).hp).toBeGreaterThan(1500);
    expect(intel(d, 0)).toBe(150);
    expect(vial(d)).toBeDefined();
  });
});

describe("the spells of the Eniripsa", () => {
  it("play their best rank only, once", () => {
    const d = cast(fight(), "Peinture de Guerre", by(3));
    const again = d.active.filter((a) => a.who === heroId(1) && a.stat === "mark").map((a) => `${a.mark}.${a.spell}`);
    expect(new Set(again).size).toBe(again.length);
  });
});

describe("the blows that do not choose", () => {
  const near = (): Duel => newDuel({ heroes: [hero(8), hero(8), hero(7), hero(8)], cells: [A, by(1), by(1, 1), by(6)], walls: new Set(), first: 0 });
  it("the Iop hurts the Eniripsa of its team standing in the zone", () => {
    const d = near();
    const s = of(d, 0).spells.find((x) => x.name[0] === "Épée Céleste")!;
    expect(s.reach).toBe("allies");
    expect(strikeIn(d, of(d, 0), s, by(1)).hits.map((h) => h.id).sort()).toEqual([heroId(1), heroId(2)].sort());
    expect(of(cast(d, "Épée Céleste", by(1)), 2).hp).toBeLessThan(3000);
  });
  it("some spare the friends", () => {
    expect(spellsOf(8).filter((s) => s.hits.length && s.reach === "foes").map((s) => s.name[0])).toEqual(expect.arrayContaining(["Épée Divine", "Ferveur"]));
  });
});

describe("the life of a summon", () => {
  it("is a share of the life its master has from the level alone", () => {
    // 90 % of 50 + 5 x 200, whatever the gear of the Ouginak.
    const d = cast(newDuel({ heroes: [hero(18), hero(8)], cells: [A, by(5)], walls: new Set(), first: 0 }), "Lance-roquet", by(1));
    expect(unitsOf(d).find((u) => u.mate?.creature.name[0] === "Roquet")!.max).toBe(945);
  });
});
