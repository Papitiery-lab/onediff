import { describe, expect, it } from "vitest";
import { ARENAS } from "./arenas";
import { think, type Act } from "./brain";
import { castIn, endTurn, foesOf, heroId, newDuel, refusalIn, spellIn, unitOf, unitsOf, usable, walkIn, type Duel, type Hero } from "./duel";
import { at, dist, type Cell } from "./grid";
import type { Sheet } from "./sheet";
import { spellsOf } from "./spells";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet = (p: Partial<Sheet> = {}): Sheet => ({ ap: 11, mp: 6, range: 2, crit: 20, summons: 4, life: 3500, init: 100, atk: { chars: five(400), power: 100, damage: 10, elementDamage: five(20), critDamage: 10, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 50, level: 200 }, res: { pct: five(20), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, ...p });
const hero = (cls: number, p: Partial<Sheet> = {}): Hero => ({ cls: String(cls), sheet: sheet(p), spells: spellsOf(cls) });
const A = at(2, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const duel = (a: Hero, b: Hero, to = by(4)) => newDuel({ heroes: [a, b], cells: [A, to], walls: new Set(), first: 0 });
const CLASSES = [...Array.from({ length: 18 }, (_, i) => i + 1), 20, 21];
const luck = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

/** Plays the acts for real; every one of them must be allowed as long as nobody died on the way. */
function perform(d: Duel, acts: Act[], roll: () => number): Duel {
  for (const a of acts) {
    if (d.over !== null) break;
    if (!unitOf(d, a.who)) continue;
    if ("walk" in a) { d = walkIn(d, a.who, a.walk)?.duel ?? d; continue; }
    const s = spellIn(d, a.who, a.spell)!;
    if (refusalIn(d, a.who, s, a.aim) === null) d = castIn(d, a.who, s, a.aim, roll).duel;
  }
  return d;
}

describe("the computer", () => {
  it("hits or summons when it can, with legal moves only", () => {
    for (const c of CLASSES) {
      const d = duel(hero(c), hero(11));
      const acts = think(d, { ms: 250 });
      let now = d;
      for (const a of acts) {
        if ("walk" in a) { const w = walkIn(now, a.who, a.walk); expect([c, !!w]).toEqual([c, true]); now = w!.duel; }
        else { const s = spellIn(now, a.who, a.spell)!; expect([c, s.name[0], refusalIn(now, a.who, s, a.aim)]).toEqual([c, s.name[0], null]); now = castIn(now, a.who, s, a.aim, null).duel; }
      }
      expect([c, unitOf(now, heroId(1))!.hp < 3500 || unitsOf(now).some((u) => u.side === 0 && !u.hero)]).toEqual([c, true]);
    }
  }, 30000);
  it("walks towards a target it cannot reach yet", () => {
    const arena = ARENAS[0];
    const d = newDuel({ heroes: [hero(8), hero(11)], cells: [arena.me, arena.dummy], walls: arena.walls, field: arena.field, first: 0 });
    const end = perform(d, think(d, { ms: 250 }), luck(1));
    expect(dist(unitOf(end, heroId(0))!.at, arena.dummy)).toBeLessThan(dist(arena.me, arena.dummy));
  });
  it("finishes a target with little life left", () => {
    const d = duel(hero(8), hero(11, { life: 60 }));
    expect(perform(d, think(d, { ms: 250 }), luck(2)).over).toBe(0);
  });
  it("summons with an Osamodas, and plays its summons", () => {
    let d = duel(hero(2), hero(11));
    let summoned = false, played = false;
    for (let i = 0; i < 4 && d.over === null; i++) {
      const acts = think(d, { ms: 300 });
      played ||= acts.some((a) => a.who !== heroId(0));
      d = perform(d, acts, luck(i + 3));
      summoned ||= unitsOf(d).some((u) => u.side === 0 && !u.hero);
      d = endTurn(endTurn(d));
    }
    expect([summoned, played]).toEqual([true, true]);
  });
  it("casts its bonuses and its movement spells at times", () => {
    let boosts = 0, moves = 0;
    for (const c of [8, 9, 10, 4, 3]) {
      let d = duel(hero(c), hero(11, { life: 9000 }), by(5));
      for (let i = 0; i < 3 && d.over === null; i++) {
        const acts = think(d, { ms: 250 });
        for (const a of acts) if ("spell" in a) { const s = spellIn(d, a.who, a.spell); if (s?.buffs.length) boosts++; if (s?.moves.length) moves++; }
        d = endTurn(endTurn(perform(d, acts, luck(i + 9))));
      }
    }
    expect([boosts > 0, moves > 0]).toEqual([true, true]);
  }, 20000);
  it("answers in time", () => {
    const d = duel(hero(9), hero(11));
    const t = performance.now();
    think(d, { ms: 200 });
    expect(performance.now() - t).toBeLessThan(1500);
  });
  it("brings a whole duel to its end", () => {
    let d = duel(hero(8), hero(9), by(5));
    const roll = luck(7);
    let n = 0;
    while (d.over === null && n++ < 60) d = endTurn(perform(d, think(d, { ms: 60 }), roll));
    expect(d.over).not.toBeNull();
    expect(foesOf(d, d.over!).find((u) => u.hero)).toBeUndefined();
  }, 20000);
  it("plays less well when asked to go easy, but still plays", () => {
    const left = (skill: number) => CLASSES.reduce((n, c) => {
      const d = duel(hero(c), hero(11, { life: 9000 }));
      const acts = think(d, { ms: 400, skill });
      expect([c, acts.length > 0]).toEqual([c, true]);
      let now = d;
      expect([c, acts.reduce((n, a) => n + ("spell" in a && a.who === heroId(0) ? spellIn(d, a.who, a.spell)!.ap : 0), 0) <= (skill < 1 ? 6 : 99)]).toEqual([c, true]);
      for (const a of acts) now = "walk" in a ? walkIn(now, a.who, a.walk)!.duel : castIn(now, a.who, spellIn(now, a.who, a.spell)!, a.aim, null).duel;
      return n + 9000 - unitOf(now, heroId(1))!.hp;
    }, 0);
    expect(left(0.5)).toBeLessThan(left(1) * 0.8);
  }, 60000);
  it("only knows the spells it can use", () => expect(usable(spellsOf(4).find((s) => s.trap)!)).toBe(false));
});
