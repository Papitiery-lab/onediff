import { describe, expect, it } from "vitest";
import { think } from "./brain";
import { castIn, heroId, newDuel, refusalIn, spellIn, unitOf, walkIn, type Hero } from "./duel";
import { at, key, type Cell, type Field } from "./grid";
import { crashFrom, hopedPush, reachOf, thrustOf, type Ground } from "./pushes";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";
import { steadyClock } from "./steady-clock";

steadyClock();

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet: Sheet = { ap: 11, mp: 5, range: 2, crit: 0, summons: 1, life: 4500, init: 100, atk: { chars: five(200), power: 100, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 520, level: 200 }, res: { pct: five(20), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const IOP = spellsOf(8);
const spell = (name: string) => IOP.find((s) => s.name[0] === name)!;
const A = at(3, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const field = newDuel({ heroes: [{ cls: "8", sheet, spells: IOP }, { cls: "8", sheet, spells: IOP }], cells: [A, by(4)], walls: new Set(), first: 0 }).field as Field;
const ground = (walls: Cell[], busy: Cell[] = []): Ground => ({ walls: new Set(walls.map(key)), field, busy: new Set(busy.map(key)) });

describe("what a push is worth", () => {
  const push = IOP.filter((s) => thrustOf(s) > 0);
  it("knows the spells that push, and how far they reach", () => {
    expect(push.map((s) => s.name[0])).toEqual(expect.arrayContaining(["Intimidation", "Violence"]));
    expect(thrustOf(spell("Pression"))).toBe(0);
    for (const s of push) expect(reachOf(s, s.range.max)).toBeGreaterThan(0);
  });
  it("counts the cells lost against a wall or somebody, none in the open", () => {
    const s = spell("Intimidation");
    expect(crashFrom(ground([]), A, by(1), s)).toBe(0);
    expect(crashFrom(ground([by(2)]), A, by(1), s)).toBe(thrustOf(s));
    expect(crashFrom(ground([], [by(2)]), A, by(1), s)).toBe(thrustOf(s));
    expect(crashFrom(ground([by(3)]), A, by(1), s)).toBe(thrustOf(s) - 1);
  });
  it("hopes for more with more push damage", () => {
    const target = { resistPct: five(0), resistFlat: five(0) } as never;
    expect(hopedPush(spell("Intimidation"), sheet.atk, target)).toBeGreaterThan(hopedPush(spell("Intimidation"), { ...sheet.atk, pushDamage: 0 }, target));
  });
  it("makes the computer throw the other against the wall behind", () => {
    const hero: Hero = { cls: "iop", sheet, spells: [spell("Intimidation"), spell("Pression")] };
    const start = newDuel({ heroes: [hero, { ...hero, sheet: { ...sheet, life: 9000 } }], cells: [A, by(2)], walls: new Set([key(by(3))]), first: 0 });
    let d = start, crashed = 0;
    for (const a of think(d, { ms: 400 })) {
      if ("walk" in a) { d = walkIn(d, a.who, a.walk)?.duel ?? d; continue; }
      const s = spellIn(d, a.who, a.spell)!;
      if (refusalIn(d, a.who, s, a.aim) !== null) continue;
      const r = castIn(d, a.who, s, a.aim, () => 0.5);
      crashed += r.event.hurt.reduce((n, h) => n + h.push, 0);
      d = r.duel;
    }
    expect(crashed).toBeGreaterThan(300);
    expect(unitOf(d, heroId(1))!.hp).toBeLessThan(9000 - 300);
  });
});
