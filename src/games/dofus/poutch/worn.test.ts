import { describe, expect, it } from "vitest";
import passives from "../data/passives.json";
import type { Attacker } from "./damage";
import { castIn, heroId, newDuel, passTurn, unitOf, walkIn, type Duel } from "./duel";
import { WORN } from "./duel-worn";
import { at, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const atk: Attacker = { chars: five(0), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200 };
const sheet: Sheet = { ap: 12, mp: 6, range: 0, crit: 0, summons: 1, life: 4000, init: 100, atk, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const A = at(2, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
/** An Iop across from another, the first one wearing these. */
const fight = (worn: number[], foe = by(1), theirs: number[] = []) => newDuel({ heroes: [worn, theirs].map((w) => ({ cls: "8", sheet, spells: spellsOf(8), worn: w })), cells: [A, foe], walls: new Set(), first: 0 });
const me = (d: Duel) => unitOf(d, 0)!;
const them = (d: Duel) => unitOf(d, heroId(1))!;
const hit = (d: Duel, who = 0, roll: (() => number) | null = null) => { const u = unitOf(d, who)!; const s = u.spells.find((x) => x.name[0] === "Pression")!; return castIn(d, who, s, unitOf(d, who ? 0 : heroId(1))!.at, roll).duel; };
const round = (d: Duel) => passTurn(passTurn(d).duel).duel;

describe("what is worn works during the fight", () => {
  it("is about items that the game tells about", () => { for (const id of Object.keys(WORN)) expect(passives).toHaveProperty(id); });
  it("Ocre and Vulbis: a turn untouched, or not", () => {
    const d = fight([7754, 6980]);
    expect([me(d).ap, me(d).atk.finalPct]).toEqual([13, 10]);
    expect(me(round(d)).ap).toBe(13);
    const struck = passTurn(hit(passTurn(d).duel, heroId(1))).duel;
    expect([me(struck).ap, me(struck).atk.finalPct, me(struck).aid.flee, me(struck).aid.lock]).toEqual([12, 0, 20, 20]);
    expect(me(round(struck)).ap).toBe(13);
  });
  it("Pourpre: one more % for each attack, for two turns", () => {
    const d = passTurn(hit(hit(passTurn(fight([694])).duel, heroId(1)), heroId(1))).duel;
    expect(me(d).atk.finalPct).toBe(2);
    expect(me(round(d)).atk.finalPct).toBe(0);
  });
  it("Turquoise: a critical hit, or its chance when nothing is drawn", () => {
    const chance = me(fight([])).spells.find((x) => x.name[0] === "Pression")!.critChance / 100;
    expect(chance).toBeGreaterThan(0);
    expect(me(hit(fight([739]))).atk.finalPct).toBeCloseTo(chance);
    expect(me(hit(fight([739]), 0, () => 0)).atk.finalPct).toBe(1);
    expect(me(hit(fight([739]), 0, () => 0.99)).atk.finalPct ?? 0).toBe(0);
  });
  it("Domakuro counts the attacks of the turn, on the first four", () => {
    expect(me(round(fight([23237]))).atk.damage).toBe(16);
    expect(me(round(hit(fight([23237])))).atk.damage).toBe(8);
    let d = fight([23237]);
    for (let i = 0; i < 6; i++) d = round(d);
    expect(me(d).atk.damage).toBe(64);
  });
  it("Dorigami: more damage once it dealt some, a shield when it dealt none", () => {
    const d = hit(hit(fight([7112])));
    expect(me(d).atk.damage).toBe(20);
    expect(them(hit(fight([7112]))).hp).toBeGreaterThan(them(d).hp);
    expect(me(passTurn(fight([7112])).duel).shield).toBe(200);
    expect(me(passTurn(d).duel).shield).toBe(0);
  });
  it("Sylvestre: power for the MP used, a heal when none was", () => {
    const w = walkIn(fight([29136], by(6)), 0, by(3))!;
    expect(me(w.duel).atk.power).toBe(24);
    const hurt = { ...fight([29136]), players: fight([29136]).players.map((t, i) => (i ? t : { ...t, hp: 1000 })) };
    expect(me(passTurn(hurt).duel).hp).toBe(1320);
  });
  it("Émeraude, Abyssal: who stands beside", () => {
    expect([me(fight([18043])).ap, me(fight([18043], by(4))).mp]).toEqual([13, 7]);
    expect(me(passTurn(fight([737])).duel).shield).toBe(200);
  });
  it("goes by turns: Mille Lieues, Ganymède, Nébuleux, Surpryz", () => {
    const d = fight([20363, 20360, 8698, 22001]);
    expect([me(d).ap, me(d).mp, me(d).atk.finalPct, me(d).crit]).toEqual([11, 7, 20, 100]);
    const two = round(d);
    expect([me(two).ap, me(two).mp, me(two).atk.finalPct, me(two).crit]).toEqual([14, 6, -10, 35]);
  });
  it("Trompe-la-Mort: over half its life, then under", () => {
    const d = fight([20358]);
    expect([me(d).hp, me(d).atk.finalPct]).toEqual([3600, 7]);
    let low = d;
    for (let i = 0; i < 5; i++) low = round(low);
    expect([me(low).hp, me(low).atk.finalPct, me(low).res.taken]).toEqual([2000, 0, -20]);
  });
  it("Source: once a fight, when half its life is gone", () => {
    const d = fight([34577]);
    const weak = { ...d, players: d.players.map((t, i) => (i ? t : { ...t, hp: 2005 })) };
    const struck = hit(passTurn(weak).duel, heroId(1));
    expect(me(struck).res.resistPct.fire).toBe(30);
    expect(me(passTurn(hit(struck, heroId(1))).duel).res.resistPct.fire).toBe(30);
  });
  it("a prysmaradite gives AP for its first turns, for less damage", () => {
    const d = fight([21996]);
    expect([me(d).ap, me(d).atk.finalPct]).toEqual([13, -10]);
    expect(me(round(round(d))).ap).toBe(13);
    expect(me(round(round(round(d)))).ap).toBe(12);
  });
  it("Sprynt holds until damage is dealt", () => {
    const d = round(fight([21995]));
    expect(me(d).is.free).toBe(true);
    expect(me(hit(d)).is.free).toBe(true);
    expect(me(round(hit(d))).is.free).toBe(false);
  });
  it("leaves a fight without them as it was", () => { expect(fight([]).deeds).toBeUndefined(); expect(hit(fight([])).deeds).toBeUndefined(); });
});
