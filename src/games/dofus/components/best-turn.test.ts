import { describe, expect, it } from "vitest";
import { at } from "../poutch/grid";
import { newDuel, heroId, spellIn, type Hero } from "../poutch/duel";
import { think } from "../poutch/brain";
import { NO_AID, type Sheet } from "../poutch/sheet";
import { spellsOf } from "../poutch/spells";
import { steadyClock } from "../poutch/steady-clock";
import { stepsOf } from "./best-turn";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet: Sheet = { ap: 11, mp: 6, range: 2, crit: 20, summons: 4, life: 3500, init: 100, atk: { chars: five(400), power: 100, damage: 10, elementDamage: five(20), critDamage: 10, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 50, level: 200 }, res: { pct: five(20), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const hero = (cls: string): Hero => ({ cls, sheet, spells: spellsOf(Number(cls)) });
const duel = (gap: number) => newDuel({ heroes: [hero("8"), hero("9")], cells: [at(2, 10), { x: at(2, 10).x + gap, y: at(2, 10).y }], walls: new Set(), first: 0 });

describe("« Mon meilleur tour »", () => {
  steadyClock();
  it("tells each action, with the AP it spends and what the enemy loses", () => {
    const d = duel(5);
    const acts = think(d, { ms: 250 });
    const { steps, damage, ap } = stepsOf(d, acts);
    expect(steps).toHaveLength(acts.length);
    expect(ap).toBe(acts.reduce((n, a) => n + ("spell" in a ? spellIn(d, a.who, a.spell)!.ap : 0), 0));
    expect(ap).toBeLessThanOrEqual(11);
    expect(damage).toBe(Math.round(steps.reduce((n, s) => n + s.damage, 0)));
    expect(damage).toBeGreaterThan(300);
    expect(steps.some((s) => s.on === heroId(1))).toBe(true);
  });
  it("does not count what is cast on oneself as damage", () => {
    const d = duel(5);
    const own = spellsOf(8).find((s) => s.name[0] === "Vitalité")!;
    const { steps } = stepsOf(d, [{ who: heroId(0), spell: own.id, aim: at(2, 10) }]);
    expect(steps).toMatchObject([{ self: true, damage: 0 }]);
  });
  it("stops at an action that cannot be done", () => {
    expect(stepsOf(duel(5), [{ who: heroId(0), walk: { x: 0, y: 0 } }]).steps).toEqual([]);
  });
});
