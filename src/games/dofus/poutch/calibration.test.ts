import { describe, expect, it } from "vitest";
import damages from "../data/spell-damage.json";
import { hit, pushHit, type Attacker, type Element, type Target } from "./damage";

/**
 * Real hits read in the game's fight log on 28/12/2026 (Dofus 3, Poutch Ingball, no resistance): a level 199 Feca
 * and an Omega 1 Ecaflip. Each spell has a range of base damage, so the logged number must be one of the values it can give.
 */
const zero = { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 };
const dummy: Target = { resistPct: zero, resistFlat: zero };
const who = (chars: Partial<typeof zero>, elementDamage: Partial<typeof zero>, o: Partial<Attacker>): Attacker => ({
  chars: { ...zero, ...chars }, elementDamage: { ...zero, ...elementDamage }, power: 0, damage: 0, critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, ...o,
});
const feca = who({ water: 1143 }, { water: 107 }, { power: 46, critDamage: 4, level: 199, pushDamage: 0 });
// The Turquoise Dofus adds 1% final damage after each critical hit: none on the first one, then 1, then 2.
const ecaflip = (finalPct: number) => who({ air: 968 }, { air: 114 }, { power: 119, critDamage: 85, rangedPct: 1, level: 200, pushDamage: 37, finalPct });

type Line = [string, Element | string, number, number];
const values = (id: number, el: Element, a: Attacker, crit: boolean) => {
  const rank = (damages as unknown as Record<string, { r: [number, number, Line[], Line[]][] }>)[id].r.at(-1)!;
  const [, , min, max] = rank[crit ? 3 : 2][0];
  return Array.from({ length: max - min + 1 }, (_, i) => hit(min + i, el, a, dummy, { crit }));
};

describe("hits read in the game", () => {
  it.each([
    ["Nimbus", 12984, "water", feca, false, 403],
    ["Giboulée", 13022, "water", feca, true, 716],
    ["Bulle", 12994, "water", feca, false, 326],
    ["Bulle, critical", 12994, "water", feca, true, 407],
    ["Réflexes", 12857, "air", ecaflip(0), true, 440],
    ["Coussinets", 12875, "air", ecaflip(1), true, 759],
    ["Fanfaronnade", 12878, "air", ecaflip(2), true, 669],
  ] as const)("%s", (_, id, el, a, crit, seen) => {
    expect(values(id, el, a, crit)).toContain(seen);
  });

  it("pushes against an obstacle", () => {
    expect(pushHit(3, feca, dummy)).toBe(98);
    expect(pushHit(2, ecaflip(1), dummy)).toBe(84);
  });
});

/** Read in the log on 01/01/2027: a level 200 Iop pushes against somebody, who takes half of it with its own push resistance (22 for the Eniripsa), and the next one behind half again. */
describe("a push shared with those behind", () => {
  const iop = (pushDamage: number) => who({}, {}, { level: 200, pushDamage });
  const [painted, eni, bare] = [-60, 22, 0].map((resistPush): Target => ({ ...dummy, resistPush }));
  it("gives the numbers of the game for two", () => {
    expect([pushHit(3, iop(532), painted), pushHit(3 / 2, iop(532), eni)]).toEqual([543, 240]);
    expect([pushHit(3, iop(538), painted), pushHit(3 / 2, iop(538), eni)]).toEqual([547, 243]);
    expect([pushHit(2, iop(538), painted), pushHit(1, iop(538), eni)]).toEqual([365, 162]);
  });
  it("gives the numbers of the game for three in a line", () => {
    expect([pushHit(2, iop(584), eni), pushHit(1, iop(584), painted), pushHit(1 / 2, iop(584), bare)]).toEqual([347, 194, 89]);
  });
});
