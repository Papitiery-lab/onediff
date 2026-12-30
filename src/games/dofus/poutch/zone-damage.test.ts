import { describe, expect, it } from "vitest";
import { CATALOG } from "../catalog";
import type { Catalog } from "../catalog-lite";
import { firstBuild, mainElement, OFFICIAL } from "../components/fight-builds";
import { damageOf } from "../spell-damage";
import type { Attacker } from "./damage";
import { castIn, endTurn, heroId, newDuel, strikeIn, unitOf, walkIn, type Hero } from "./duel";
import { at, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
/** No characteristic nor bonus: a spell deals its base damage. */
const atk: Attacker = { chars: five(0), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, level: 200 };
const sheet: Sheet = { ap: 12, mp: 6, range: 0, crit: 0, summons: 3, life: 3000, init: 100, atk, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const IOP = 8;
const hero = (cls: number): Hero => ({ cls: String(cls), sheet, spells: spellsOf(cls) });
const spell = (cls: number, name: string) => spellsOf(cls).find((s) => s.name[0] === name)!;
const A = at(2, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
/** Seats: the caster, a foe, a teammate, a second foe. */
const fight = (...cells: Cell[]) => newDuel({ heroes: cells.map(() => hero(IOP)), cells, walls: new Set(), first: 0 });
const dealt = (cls: number, name: string, d: ReturnType<typeof fight>, aim: Cell, to = 1) => {
  const h = strikeIn(d, unitOf(d, heroId(0))!, spell(cls, name), aim).hits.find((x) => x.id === heroId(to))?.normal;
  return h && [h.min, h.max];
};

describe("the damage of the Iop, from the game's data", () => {
  it("Concentration hits a player with its lower damage", () => {
    expect(dealt(IOP, "Concentration", fight(A, by(1)), by(1))).toEqual([20, 24]);
    expect(spell(IOP, "Concentration").onSummons?.hits[0]).toMatchObject({ min: 30, max: 34 });
  });
  it("Tumulte gains 20 base damage for each enemy in its zone", () => {
    expect(dealt(IOP, "Tumulte", fight(A, by(1)), by(1))).toEqual([39, 41]);
    expect(dealt(IOP, "Tumulte", fight(A, by(1), by(0, 5), by(2)), by(1))).toEqual([59, 61]);
  });
  it("Zénith is worth more with all the MP left", () => {
    const d = fight(A, by(1));
    expect(dealt(IOP, "Zénith", d, by(1))).toEqual([79, 87]);
    // Three of the six MP used: half of the second line.
    const walked = walkIn(d, heroId(0), by(0, 1))!;
    const back = walkIn(walked.duel, heroId(0), A)!.duel;
    expect(unitOf(back, heroId(0))!.mp).toBeLessThan(6);
    const [min] = dealt(IOP, "Zénith", back, by(1))!;
    expect(min).toBe(27 + Math.floor((52 * unitOf(back, heroId(0))!.mp) / 6));
  });
  it("Épée du Jugement strikes a second time two turns later, once", () => {
    let d = castIn(fight(A, by(1)), heroId(0), spell(IOP, "Épée du Jugement"), by(1), () => 0.5).duel;
    const life = () => unitOf(d, heroId(1))!.hp;
    const after = life();
    expect(after).toBe(3000 - 33);
    d = endTurn(endTurn(d));
    expect(life()).toBe(after);
    d = endTurn(endTurn(d));
    expect(life()).toBe(after - 50);
    d = endTurn(endTurn(d));
    expect(life()).toBe(after - 50);
  });
  it("loses 10 % for each cell away from the centre of the zone", () => {
    // Épée de Iop: 37 to 41 in a cross of 3 cells.
    expect(dealt(IOP, "Épée de Iop", fight(A, by(3)), by(3))).toEqual([37, 41]);
    expect(dealt(IOP, "Épée de Iop", fight(A, by(5)), by(3))).toEqual([Math.floor(37 * 0.8), Math.floor(41 * 0.8)]);
  });
});

describe("spells that deal damage", () => {
  /** What they need is not played: a card in hand, a rune, an elemental state, an attacker (Parade) or who crosses its edge (Holmgang), a carried target, the life of the caster or the life already eroded, a heal. */
  const NOT_PLAYED = [
    "Décadence", "Concentration de Chakra", "Dérobade", "Glas", "Topkaj", "Tromperie", "Bluff", "Rekop", "Représailles", "Sacrifice Vaudou", "Perfusion", "Transfusion", "Châtiment",
    "Brancard", "Pandikulation", "Propulsion", "Eau-de-vie", "Cascade", "Mascarade", "Transfiguration", "Distribution", "Runification", "Manifestation", "Drain Élémentaire", "Traversée",
    "Surcharge Runique", "Proie", "Parade", "Holmgang", "Épée Opaline", "Faux Ténébreuse", "Tour d'Ivoire",
  ];
  it("all deal some, but for those we know of", () => {
    const silent = Array.from({ length: 21 }, (_, i) => spellsOf(i + 1).filter((s) => !s.common)).flat().filter((s) => {
      const d = damageOf(s.id);
      return /occasionn|inflige|vole(r)?\b[^.•]*\bvie\b/i.test(s.text[0]) && !s.hits.length && !s.trap && !s.summon && !s.glyphs.some((g) => g.hits.length) && !d?.extras.some((e) => e.kind.startsWith("d."));
    }).map((s) => s.name[0]);
    expect(silent.filter((n) => !NOT_PLAYED.includes(n))).toEqual([]);
    expect(NOT_PLAYED.filter((n) => !silent.includes(n))).toEqual([]);
  });
});

describe("the gear a class starts with", () => {
  const cat = CATALOG as unknown as Catalog;
  it("is one of its strongest element", () => {
    expect(mainElement(IOP)).toBe("str");
    for (const c of cat.classes) {
      const b = OFFICIAL.find((o) => o.id === firstBuild(c.s, cat))!;
      expect([c.s, b.mode?.el?.[0]]).toEqual([c.s, b.cls ? b.mode?.el?.[0] : mainElement(c.i)]);
      expect(b.level).toBeGreaterThanOrEqual(199);
    }
  });
});
