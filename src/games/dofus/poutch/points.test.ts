import { describe, expect, it } from "vitest";
import { castIn, heroId, limitIn, newDuel, passTurn, refusalIn, roadsOf, unitsOf, walkIn, type Duel } from "./duel";
import { drainedIn } from "./duel-effects";
import { at, TRAINING, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";
import { castOn, duelOf, roundOn, walkOn, type Training } from "./training";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet: Sheet = {
  ap: 12, mp: 6, range: 2, crit: 40, summons: 3, life: 4000, init: 100, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: { ...NO_AID, wis: 100, apDodge: 30, mpDodge: 30, apLoss: 40, mpLoss: 40, lock: 30, flee: 20 },
  atk: { chars: five(300), power: 0, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200 },
};
const CLASSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21];
const A = at(4, 8);
const start = (cls: number): Training => ({
  cls: String(cls), sheet, spells: spellsOf(cls), field: TRAINING, walls: new Set(), me: A, dummy: { x: A.x + 2, y: A.y }, trail: { meBefore: null, dummyBefore: null, carried: false }, turn: 6, spent: { ap: 0, mp: 0 },
  active: [], traps: [], allies: [], casts: [], res: { pct: five(0), flat: five(0), push: 0 }, grounds: [], later: [],
});
const next = (r: { after: Partial<Training> }, t: Training): Training => ({ ...t, ...r.after });
const dice = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
/** Whoever has a part of an AP or of an MP. */
const split = (d: Duel) => unitsOf(d).filter((u) => ![u.ap, u.mp, u.full.ap, u.full.mp].every(Number.isInteger)).map((u) => `${u.id} : ${u.ap} AP, ${u.mp} MP`);
const aims = (d: Duel, who: number, reach = 6): Cell[] => { const me = unitsOf(d).find((u) => u.id === who)!; return [...unitsOf(d).map((u) => u.at), ...d.field.cells.filter((c) => Math.abs(c.x - me.at.x) + Math.abs(c.y - me.at.y) <= reach)]; };

describe("AP and MP go by whole points", () => {
  it("steals whole MP from the dummy with Murmure", () => {
    let t = start(7);
    const s = t.spells.find((x) => x.name[0] === "Murmure")!;
    t = next(castOn(t, 0, s, t.dummy), t);
    const [me, dummy] = unitsOf(duelOf(t));
    expect([me.mp, dummy.mp]).toEqual([7, 5]);
  });
  it("evens out over several tries: one point out of two at even odds", () => {
    let d = duelOf(start(7));
    const taken = [1, 2, 3, 4, 5, 6].map(() => {
      const [me, dummy] = unitsOf(d);
      const r = drainedIn(d, { ...me, aid: { ...me.aid, mpLoss: 1 } }, dummy, "mp", 1, null);
      d = r.duel;
      return r.n;
    });
    expect(taken).toEqual([1, 0, 1, 0, 1, 0]);
  });
  it.each(CLASSES)("keeps them whole in the training, every spell of class %i", (cls) => {
    const roll = dice(cls);
    let t = start(cls);
    for (let turn = 0; turn < 12; turn++) {
      for (let i = 0; i < 10; i++) {
        const d = duelOf(t);
        const all = unitsOf(d).filter((u) => u.side === 0);
        const u = roll() < 0.8 ? all[0] : all[Math.floor(roll() * all.length)];
        const can = u.spells.filter((s) => limitIn(d, u, s) === null);
        if (!can.length) continue;
        const s = can[Math.floor(roll() * can.length)];
        const aim = aims(d, u.id).find((c) => refusalIn(d, u.id, s, c) === null);
        if (!aim) continue;
        t = next(castOn(t, u.id, s, aim), t);
        expect(split(duelOf(t)), s.name[0]).toEqual([]);
      }
      const road = [...roadsOf(duelOf(t), 0).values()].filter((x) => x.from !== null);
      const w = road.length ? walkOn(t, 0, road[Math.floor(roll() * road.length)].c) : null;
      if (w) t = next(w, t);
      t = next(roundOn(t), t);
      expect(split(duelOf(t))).toEqual([]);
    }
  });
  it.each(CLASSES)("keeps them whole in a fight, class %i against the next one", (cls) => {
    const roll = dice(cls * 7);
    const other = CLASSES[(CLASSES.indexOf(cls) + 1) % CLASSES.length];
    let d = newDuel({ heroes: [cls, other].map((c) => ({ cls: String(c), sheet, spells: spellsOf(c) })), cells: [A, { x: A.x + 2, y: A.y }], walls: new Set(), field: TRAINING, first: 0 });
    for (let turn = 0; turn < 24 && d.over === null; turn++) {
      const id = heroId(d.playing);
      for (let i = 0; i < 8 && d.over === null; i++) {
        const u = unitsOf(d).find((x) => x.id === id);
        if (!u) break;
        const can = u.spells.filter((s) => limitIn(d, u, s) === null);
        const s = can[Math.floor(roll() * can.length)];
        const aim = s && aims(d, id).find((c) => refusalIn(d, id, s, c) === null);
        if (!aim) continue;
        d = castIn(d, id, s, aim, roll).duel;
        expect(split(d), s.name[0]).toEqual([]);
      }
      if (d.over !== null) break;
      const road = [...roadsOf(d, id).values()].filter((x) => x.from !== null);
      if (road.length) d = walkIn(d, id, road[Math.floor(roll() * road.length)].c, roll)?.duel ?? d;
      if (d.over === null) d = passTurn(d, roll).duel;
      expect(split(d)).toEqual([]);
    }
  });
});
