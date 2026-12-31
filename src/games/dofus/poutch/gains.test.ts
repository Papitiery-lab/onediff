import { describe, expect, it } from "vitest";
import { castIn, endTurn, heroId, newDuel, passTurn, unitOf, unitsOf, type Duel } from "./duel";
import { at, TRAINING, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
/** Every removal that can be dodged goes through nine times out of ten, and the dice always say yes. */
const sheet: Sheet = {
  ap: 20, mp: 6, range: 6, crit: 0, summons: 3, life: 60000, init: 100, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: { ...NO_AID, apDodge: 1, mpDodge: 1, apLoss: 900, mpLoss: 900 },
  atk: { chars: five(300), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200 },
};
const ME = at(4, 8);
const go = (dx: number, dy = 0): Cell => ({ x: ME.x + dx, y: ME.y + dy });
const yes = () => 0.5;
const [me, foe] = [heroId(0), heroId(1)];
function fight(cls: number, other: number, away: number, turns = 10): Duel {
  let d = newDuel({ heroes: [cls, other].map((c) => ({ cls: String(c), sheet, spells: spellsOf(c) })), cells: [ME, go(away)], walls: new Set(), field: TRAINING, first: 0, roll: yes } as Parameters<typeof newDuel>[0]);
  for (let i = 0; i < turns; i++) d = endTurn(d);
  return d;
}
const cast = (d: Duel, who: number, name: string, aim: Cell) => castIn(d, who, unitOf(d, who)!.spells.find((s) => s.name[0] === name)!, aim, yes);
const pass = (d: Duel) => passTurn(d, yes).duel;
const points = (d: Duel, who = me) => { const u = unitOf(d, who)!; return [u.ap, u.mp]; };

describe("AP and MP won during the fight", () => {
  it("keeps the AP of Conservation, won while the others play, for the next turn of who took the blows", () => {
    let d = pass(cast(fight(5, 9, 4), me, "Conservation", ME).duel);
    for (let i = 0; i < 2; i++) d = cast(d, foe, "Flèche Cinglante", ME).duel;
    d = pass(d);
    expect(points(d)[0]).toBe(22);
    expect(points(pass(pass(d)))[0]).toBe(20);
  });
  it("keeps the MP of Dérobade for the next turn too", () => {
    let d = pass(cast(fight(4, 8, 1), me, "Dérobade", ME).duel);
    d = pass(cast(d, foe, "Pression", ME).duel);
    expect(points(d)[1]).toBeGreaterThan(6);
    expect(points(pass(pass(d)))[1]).toBe(6);
  });
  it("swaps the Sram with its Double at the end of its second turn, for 2 MP", () => {
    let d = cast(fight(4, 8, 4), me, "Double", go(0, 1)).duel;
    d = pass(pass(d));
    expect(unitsOf(d).filter((u) => !u.hero)).toHaveLength(1);
    d = pass(d);
    expect([unitsOf(d).filter((u) => !u.hero), unitOf(d, me)!.at]).toEqual([[], go(0, 1)]);
    expect(points(pass(d))[1]).toBe(8);
  });
  it.each(["Ébriété", "Ivresse"])("gives 1 AP back to the Pandawa who lifts the barrel of %s", (name) => {
    const d = cast(fight(12, 8, 4), me, name, go(1)).duel;
    const { ap } = unitOf(d, me)!;
    const s = unitOf(d, me)!.spells.find((x) => x.name[0] === "Karcham")!;
    expect(unitOf(castIn(d, me, s, go(1), yes).duel, me)!.ap).toBe(ap - s.ap + 1);
  });
  it("gives the MP of Cri du Corbac to the caster and to the friend it aims at", () => {
    let d = cast(fight(2, 8, 4), me, "Crapipaud", go(1)).duel;
    const pet = unitsOf(d).find((u) => !u.hero)!;
    d = cast(d, me, "Cri du Corbac", go(1)).duel;
    expect([points(d)[1], unitOf(d, pet.id)!.mp]).toEqual([7, pet.mp + 1]);
    expect(points(cast(fight(2, 8, 4), me, "Cri du Corbac", go(4)).duel, foe)[1]).toBe(6);
  });
  it("gives the caster the MP that Ronces Agressives and Périscope steal", () => {
    const a = cast(fight(10, 8, 3), me, "Ronces Agressives", go(3)).duel;
    expect([points(a)[1], points(a, foe)[1]]).toEqual([7, 5]);
    const b = cast(cast(fight(15, 8, 3), me, "Périscope", go(3)).duel, me, "Ressac", go(3)).duel;
    expect([points(b)[1], points(b, foe)[1]]).toEqual([7, 5]);
  });
  it("steals the AP of a target in Téléfrag with Ralentissement, and only takes them from another", () => {
    const a = cast(fight(5, 8, 3), me, "Ralentissement", go(3)).duel;
    expect([points(a)[0], points(a, foe)[0]]).toEqual([18, 19]);
  });
  it("starts at low tide: Longue-vue takes MP once the tide is high, not before", () => {
    const d = fight(15, 8, 3);
    expect(points(cast(d, me, "Longue-vue", go(3)).duel, foe)[1]).toBe(6);
    expect(points(cast(cast(d, me, "Marée", ME).duel, me, "Longue-vue", go(3)).duel, foe)[1]).toBe(4);
  });
  it("raises Flèche de Rédemption by each removal that went through, not from the start", () => {
    const hit = (d: Duel) => cast(d, me, "Flèche de Rédemption", go(5)).event.hurt[0].n;
    const d = fight(9, 8, 5);
    const once = cast(d, me, "Flèche Cinglante", go(5)).duel;
    const twice = cast(once, me, "Flèche Glacée", go(5)).duel;
    expect([hit(once) > hit(d), hit(twice) > hit(once)]).toEqual([true, true]);
  });
  it("raises Œil pour Œil by the blows taken the turn before, for one turn", () => {
    const hit = (d: Duel) => cast(d, me, "Œil pour Œil", go(1)).event.hurt[0].n;
    const d = fight(9, 8, 1);
    const struck = pass(cast(pass(d), foe, "Pression", ME).duel);
    expect(hit(struck)).toBeGreaterThan(hit(d));
    expect(hit(pass(pass(struck)))).toBe(hit(d));
  });
});
