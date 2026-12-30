import { describe, expect, it } from "vitest";
import { painOf } from "./blood";
import type { Attacker } from "./damage";
import { castIn, endTurn, heroId, maxRange, newDuel, refusalIn, strikeIn, unitOf, type Duel, type Hero } from "./duel";
import { key, TRAINING, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { partly, spellsOf } from "./spells";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
/** No characteristic nor bonus: a spell deals its base damage. */
const atk: Attacker = { chars: five(0), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, level: 200 };
const sheet: Sheet = { ap: 40, mp: 6, range: 0, crit: 0, summons: 3, life: 3000, init: 100, atk, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const [IOP, SAC] = [8, 11];
const hero = (cls: number): Hero => ({ cls: { [IOP]: "iop", [SAC]: "sacrieur" }[cls]!, sheet, spells: spellsOf(cls) });
const A: Cell = { x: 5, y: 1 };
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
/** Seats: a Sacrieur, an Iop across, an Iop of its side, a second Iop across. Transposition only opens on the second turn. */
const fight = (...cells: Cell[]): Duel => ({ ...newDuel({ heroes: cells.map((_, i) => hero(i ? IOP : SAC)), cells, walls: new Set(), first: 0 }), turn: 5 });
const cast = (d: Duel, name: string, aim: Cell, seat = 0) => {
  expect([name, TRAINING.on.has(key(aim))]).toEqual([name, true]);
  const u = unitOf(d, heroId(seat))!;
  const s = u.spells.find((x) => x.name[0] === name)!;
  expect([name, refusalIn(d, u.id, s, aim)]).toEqual([name, null]);
  return castIn(d, u.id, s, aim, () => 0.5).duel;
};
const of = (d: Duel, seat: number) => unitOf(d, heroId(seat))!;
const spell = (d: Duel, name: string) => of(d, 0).spells.find((s) => s.name[0] === name)!;
const at100 = (d: Duel, seat: number, pct: number): Duel => ({ ...d, players: d.players.map((t, i) => (i === seat ? { ...t, hp: Math.round((t.max * pct) / 100) } : t)) });
const until = (d: Duel, seat: number) => { do d = endTurn(d); while (d.playing !== seat); return d; };
const swords = (d: Duel) => d.players[0].mates;

describe("the pain of the Sacrieur", () => {
  it("grows by a level for each tenth of its life lost", () => {
    expect([100, 99, 90, 89, 50, 49, 10, 9].map((n) => painOf(n, 100))).toEqual([0, 1, 1, 2, 5, 6, 9, 10]);
  });
  it("strikes harder, and suffers less", () => {
    const d = fight(A, by(1));
    // Hostilité, 15 to 18, at 45 % of its life: 19 % more.
    const dealt = (x: Duel) => strikeIn(x, of(x, 0), spell(x, "Hostilité"), by(1)).hits[0].normal;
    expect(dealt(d)).toMatchObject({ min: 15, max: 18 });
    expect(dealt(at100(d, 0, 45))).toMatchObject({ min: 17, max: 21 });
    expect(of(at100(d, 0, 5), 0).res.taken).toBe(-30);
    expect(of(at100(d, 1, 5), 1).res.taken).toBe(0);
  });
  it("is shared with its Swords", () => {
    const d = cast(at100(fight(A, by(4)), 0, 45), "Épée Vorace", by(1));
    expect(unitOf(d, swords(d)[0].n)!.res.taken).toBe(-19);
  });
  it("carries further from the sixth level on", () => {
    const d = fight(A, by(5));
    for (const [name, far] of [["Attirance", 10], ["Transposition", 9], ["Liens du Sang", 5]] as const) {
      expect([name, maxRange(d, of(d, 0), spell(d, name))]).toEqual([name, far]);
      const low = at100(d, 0, 45);
      expect([name, maxRange(low, of(low, 0), spell(d, name))]).toEqual([name, far + 4]);
    }
  });
});

describe("the life a Sacrieur gives up", () => {
  it("goes before the blow, a tenth of what is left", () => {
    for (const [name, base] of [["Carnage", 46], ["Entaille", 49], ["Immolation", 42], ["Déchaînement", 41]] as const) {
      const d = cast(at100(fight(A, by(1)), 0, 95), name, by(1));
      expect([name, of(d, 0).hp, of(d, 0).max]).toEqual([name, 2850 - 285, 3000]);
      // From level 1 to level 2 on the way: 3 % more, not 1.
      expect([name, 3000 - of(d, 1).hp]).toEqual([name, Math.floor(base * 1.03)]);
    }
  });
  it("never goes through a shield nor kills", () => {
    const d = cast({ ...fight(A, by(1)), players: at100(fight(A, by(1)), 0, 100).players.map((t, i) => (i ? t : { ...t, hp: 5 })) }, "Entaille", by(1));
    expect(of(d, 0).hp).toBe(5);
  });
  it("makes the damage of Châtiment and Transfusion", () => {
    const near = fight(A, by(1), by(0, 2));
    const d = cast(at100(near, 0, 50), "Châtiment", A);
    expect([of(d, 0).hp, 3000 - of(d, 1).hp]).toEqual([1500 - 225, 225]);
    const t = cast(at100(at100(near, 0, 50), 2, 50), "Transfusion", A);
    expect([of(t, 0).hp, 3000 - of(t, 1).hp, of(t, 2).hp]).toEqual([1350, 150, 1650]);
  });
  it("makes Punition worth the life that no heal gives back", () => {
    const d = fight(A, by(1));
    const worn = { ...d, players: d.players.map((t, i) => (i ? t : { ...t, hp: 1500, max: 2000 })) };
    const hit = strikeIn(worn, of(worn, 0), spell(d, "Punition"), by(1)).hits[0].normal!;
    // 31 to 35 at level 3 (75 % of its life), and 35 % of 1000.
    expect([hit.min, hit.max]).toEqual([Math.floor(31 * 1.05) + 350, Math.floor(35 * 1.05) + 350]);
  });
});

describe("the spells of the Sacrieur", () => {
  it("says none of them is left out", () => {
    expect(spellsOf(SAC).filter((s) => !s.common && partly(s)).map((s) => s.name[0])).toEqual([]);
  });
  it("Supplice heals those who strike its target next", () => {
    const d = cast(at100(fight(A, by(1)), 0, 50), "Supplice", by(1));
    const once = of(d, 0).hp;
    const dealt = of(d, 1).hp;
    const two = cast(d, "Hostilité", by(1));
    expect(of(two, 0).hp - once).toBe(Math.floor((dealt - of(two, 1).hp) * 0.2));
  });
  it("Attirance, Liens du Sang and Fluctuation go further in pain", () => {
    const pulled = (pct: number) => of(cast(at100(fight(A, by(10)), 0, pct), "Attirance", by(10)), 1).at.x - A.x;
    expect([pulled(100), pulled(40)]).toEqual([1, 1]);
    const d = fight(A, by(5));
    expect(of(cast(d, "Liens du Sang", by(5)), 0).at).toEqual(by(4));
    const low = at100(fight(A, by(9)), 0, 40);
    expect(of(cast(low, "Liens du Sang", by(9)), 0).at).toEqual(by(8));
    const armed = cast(d, "Épée Dansante", by(1));
    const mp = (x: Duel) => [of(x, 0).mp, unitOf(x, swords(x)[0].n)!.mp];
    const [mine, its] = mp(armed);
    expect(mp(cast(armed, "Fluctuation", A))).toEqual([mine + 2, its + 2]);
    const hurt = at100(armed, 0, 40);
    expect(mp(cast(hurt, "Fluctuation", A))).toEqual([mine + 4, its + 4]);
  });
  it("Liens du Sang brings it closer each time it is struck", () => {
    const d = cast(fight(A, by(5)), "Liens du Sang", by(5));
    const back = { ...d, players: d.players.map((t, i) => (i ? { ...t, at: by(6) } : { ...t, at: A })) };
    expect(of(cast(until(back, 1), "Épée Céleste", by(4), 1), 0).at).toEqual(A);
    const struck = cast({ ...until(back, 1), players: until(back, 1).players.map((t, i) => (i ? { ...t, at: by(3) } : t)) }, "Épée Céleste", A, 1);
    expect(of(struck, 0).at).toEqual(by(2));
  });
  it("Mutilation costs life each turn for its power, then turns into a shield", () => {
    let d = cast(fight(A, by(5)), "Mutilation", A);
    expect([of(d, 0).hp, of(d, 0).atk.power]).toEqual([2700, 150]);
    d = until(d, 0);
    expect([of(d, 0).hp, of(d, 0).atk.power]).toEqual([2430, 150]);
    const early = cast(d, "Mutilation", A);
    expect([of(early, 0).hp, of(early, 0).atk.power, of(early, 0).shield]).toEqual([2430, 0, 450]);
    d = until(until(d, 0), 0);
    const late = cast(d, "Mutilation", A);
    expect(of(late, 0).shield).toBe(750);
    expect(of(until(late, 0), 0).hp).toBe(of(late, 0).hp);
  });
  it("Berserk goes with the pain, or with a second cast", () => {
    const d = cast(fight(A, by(1), by(0, 1)), "Berserk", A);
    expect([of(d, 0).hp, of(d, 0).atk.spellPct, of(d, 0).is.free, of(d, 0).healed]).toEqual([900, 10, true, -70]);
    expect(of(until(d, 0), 0).atk.spellPct).toBe(10);
    const again = cast(until(until(d, 0), 0), "Berserk", A);
    expect([of(again, 0).hp, of(again, 0).atk.spellPct, of(again, 0).is.free]).toEqual([900, 0, false]);
    expect(of(until(at100(d, 0, 60), 0), 0).atk.spellPct).toBe(0);
  });
  it("Libation heals at the end of the next turn, more with the pain", () => {
    const d = cast(at100(fight(A, by(5)), 0, 60), "Libation", A);
    expect(of(d, 0).hp).toBe(1260);
    const mine = until(d, 0);
    expect(of(mine, 0).hp).toBe(1260);
    // 42 % of its life: level 6, 19 % of 3000.
    expect(of(endTurn(mine), 0).hp).toBe(1260 + 570);
    expect(of(until(endTurn(mine), 1), 0).hp).toBe(1260 + 570);
  });
  it("Perfusion heals its friends with what it suffers, and gives life only below the sixth level", () => {
    const cells = [A, by(1), by(0, 1)];
    const d = cast(at100(fight(...cells), 2, 50), "Perfusion", A);
    expect([of(d, 0).hp, of(d, 2).hp]).toEqual([2700, 1800]);
    const low = cast(at100(at100(fight(...cells), 0, 40), 2, 50), "Perfusion", A);
    expect([of(low, 0).hp, of(low, 2).hp]).toEqual([1200, 1500]);
    const struck = cast(until(d, 1), "Pression", A, 1);
    expect(of(struck, 2).hp).toBe(1800 + Math.floor((2700 - of(struck, 0).hp) * 0.3));
  });
  it("Couronne d'Épines gives back the blows from beside, and shields more in pain", () => {
    const d = cast(fight(A, by(1), by(0, 5), by(-1)), "Couronne d'Épines", A);
    expect(of(d, 0).shield).toBe(300);
    expect(of(cast(at100(fight(A, by(1), by(0, 5), by(-1)), 0, 40), "Couronne d'Épines", A), 0).shield).toBe(600);
    const struck = cast(until(d, 1), "Pugilat", A, 1);
    const n = 300 - of(struck, 0).shield;
    expect(n).toBeGreaterThan(0);
    expect(3000 - of(struck, 1).hp).toBe(n);
    // The friend of the striker stands in the zone of Pugilat: it takes that blow as well.
    expect(3000 - of(struck, 3).hp).toBeGreaterThan(n);
  });
  it("Pilori heals it once when its target is struck from beside, each time in pain", () => {
    const d = cast(at100(fight(A, by(1)), 0, 60), "Pilori", by(1));
    expect(of(d, 1).is.fixed).toBe(true);
    const once = cast(d, "Supplice", by(1));
    expect(of(once, 1).is.fixed).toBe(false);
    // Its own steal, then a tenth of its life.
    expect(of(once, 0).hp).toBe(1800 + 13 + 300);
    const low = cast(cast(at100(fight(A, by(1)), 0, 30), "Pilori", by(1)), "Supplice", by(1));
    expect([of(low, 1).is.fixed, of(low, 0).hp > 1200]).toEqual([true, true]);
  });
  it("Sacrifice takes the blows meant for its friends", () => {
    const d = cast(fight(A, by(0, 2), by(0, 1)), "Sacrifice", A);
    const struck = cast(until(d, 1), "Pugilat", by(0, 1), 1);
    expect(of(struck, 2).hp).toBe(3000);
    expect(of(struck, 0).hp).toBeLessThan(3000);
  });
  it("Sacrifice takes back the life of its Swords", () => {
    const d = cast(at100(fight(A, by(5)), 0, 10), "Épée Vorace", by(1));
    const life = swords(d)[0].hp;
    const done = cast(d, "Sacrifice", A);
    expect(swords(done)).toEqual([]);
    expect(of(done, 0).hp).toBe(300 + Math.floor(life / 2));
  });
  it("Pénitence swaps places when a blow comes", () => {
    const friend = cast(fight(A, by(0, 3), by(0, 2)), "Pénitence", by(0, 2));
    expect([of(friend, 0).at, of(friend, 2).at]).toEqual([by(0, 2), A]);
    const foe = cast(fight(A, by(3)), "Pénitence", by(3));
    const hit = cast({ ...until(foe, 1), players: until(foe, 1).players.map((t, i) => (i ? { ...t, at: by(2) } : t)) }, "Pugilat", by(3), 1);
    expect([of(hit, 0).at, of(hit, 1).at]).toEqual([by(2), by(3)]);
    const own = cast(fight(A, by(1)), "Pénitence", A);
    const back = cast(until(own, 1), "Pugilat", A, 1);
    expect([of(back, 0).at, of(back, 1).at]).toEqual([by(1), A]);
  });
  it("the Rituel de Jashin sends the damage of one to the other", () => {
    const d = cast(fight(A, by(2)), "Rituel de Jashin", by(2));
    expect(of(d, 0).is.free).toBe(true);
    const mine = cast(d, "Hostilité", by(2));
    const n = 3000 - of(mine, 1).hp;
    expect(n).toBeGreaterThan(10);
    expect(3000 - of(mine, 0).hp).toBe(n);
    // Out of its glyph, nothing goes across any more.
    const out = { ...d, players: d.players.map((t, i) => (i ? t : { ...t, at: by(-4) })) };
    expect(of(out, 0).is.free).toBe(false);
    expect(of(cast(out, "Hostilité", by(2)), 0).hp).toBe(3000);
  });
});
