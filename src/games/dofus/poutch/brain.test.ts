import { describe, expect, it } from "vitest";
import { ARENAS, startsOf } from "./arenas";
import { think, type Act } from "./brain";
import { castIn, endTurn, foesOf, heroId, newDuel, onGround, refusalIn, spellIn, unitOf, unitsOf, walkIn, type Duel, type Hero } from "./duel";
import { at, dist, sees, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";
import { creatureOf } from "./summons";

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet = (p: Partial<Sheet> = {}): Sheet => ({ ap: 11, mp: 6, range: 2, crit: 20, summons: 4, life: 3500, init: 100, atk: { chars: five(400), power: 100, damage: 10, elementDamage: five(20), critDamage: 10, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 50, level: 200 }, res: { pct: five(20), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID, ...p });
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
  it("hits, summons or lays something when it can, with legal moves only", () => {
    const idle: number[] = [];
    for (const c of CLASSES) {
      const d = duel(hero(c), hero(11));
      const acts = think(d, { ms: 500 });
      let now = d;
      for (const a of acts) {
        if ("walk" in a) { const w = walkIn(now, a.who, a.walk); expect([c, !!w]).toEqual([c, true]); now = w!.duel; }
        else { const s = spellIn(now, a.who, a.spell)!; expect([c, s.name[0], refusalIn(now, a.who, s, a.aim)]).toEqual([c, s.name[0], null]); now = castIn(now, a.who, s, a.aim, null).duel; }
      }
      if (!(unitOf(now, heroId(1))!.hp < 3500 || unitsOf(now).some((u) => u.side === 0 && !u.hero) || now.traps.length + now.grounds.length > 0)) idle.push(c);
    }
    // On a busy machine one of them may only have had the time to see that it could protect itself.
    expect(idle.length).toBeLessThan(3);
  }, 30000);
  it("walks towards a target it cannot reach yet", () => {
    const arena = ARENAS[0];
    const d = newDuel({ heroes: [hero(8), hero(11)], cells: [arena.me, arena.dummy], walls: arena.walls, field: arena.field, first: 0 });
    const end = perform(d, think(d, { ms: 250 }), luck(1));
    expect(dist(unitOf(end, heroId(0))!.at, arena.dummy)).toBeLessThan(dist(arena.me, arena.dummy));
  });
  it("comes round the walls to see a target that stays hidden", () => {
    // The Crâ keeps its distance by plan: it must not wait for ever behind a wall for all that.
    // The time it has on the site against one opponent: with less, it sometimes settles for blows round the corner.
    for (const cls of [9, 13]) {
      const arena = ARENAS.filter((a) => !a.team)[0];
      const [me, them] = startsOf(arena, 1);
      let d = newDuel({ heroes: [hero(cls), hero(11)], cells: [them, me], walls: arena.walls, field: arena.field, first: 0 });
      expect([cls, sees(them, me, arena.walls)]).toEqual([cls, false]);
      let met = false;
      for (let i = 0; i < 6 && d.over === null && !met; i++) {
        d = perform(d, think(d, { ms: 900 }), luck(5));
        // It aimed at the target itself, not at a cell beside it.
        met = d.over === 0 || d.players[0].casts.some((c) => c.on === heroId(1));
        if (d.over === null) d = endTurn(endTurn(d));
      }
      expect([cls, met]).toEqual([cls, true]);
    }
  }, 40000);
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
  it("spends its AP even with many summons around and hardly any time to think", () => {
    // An Osamodas with its creatures out, then the turn of a Iop.
    let d = duel(hero(2), hero(8), by(4));
    for (let i = 0; i < 2; i++) d = endTurn(endTurn(perform(d, think(d, { ms: 900 }), luck(i + 1))));
    d = endTurn(d);
    expect(unitsOf(d).filter((u) => u.side === 0 && !u.hero).length).toBeGreaterThan(1);
    const full = unitOf(d, heroId(1))!.ap;
    for (const ms of [0, 1, 2, 3, 5, 8, 15, 30, 90]) {
      const spent = think(d, { ms }).reduce((n, a) => n + ("spell" in a && a.who === heroId(1) ? spellIn(d, a.who, a.spell)!.ap : 0), 0);
      expect([ms, full - spent <= 3, spent]).toEqual([ms, true, spent]);
    }
  }, 20000);
  it("has its creatures strike the summon beside them when no player is in reach", () => {
    const start = newDuel({ heroes: [hero(9), hero(2)], cells: [at(2, 10), at(14, 10)], walls: new Set(), first: 0 });
    const mate = (n: number, id: number, x: number) => ({ n, at: { x: at(2, 10).x + x, y: at(2, 10).y }, before: null, creature: creatureOf(id, id === 246 ? 3 : 2)!, spell: 0, born: 0, bonus: [], spent: { ap: 0, mp: 0 }, leaves: null, then: null, under: null, hp: 2500, max: 2500, casts: [] });
    const d = { ...start, last: 2, players: [{ ...start.players[0], mates: [mate(1, 246, 5)] }, { ...start.players[1], mates: [mate(2, 8077, 6)] }] } as unknown as Duel;
    expect(think(d, { ms: 400 }).some((a) => a.who === 1 && "spell" in a)).toBe(true);
  });
  it("lets a Sacrifiée blow up beside the enemy", () => {
    const doll = creatureOf(5898, 6)!;
    const start = duel(hero(10), hero(8), by(4));
    const mate = { n: 1, at: by(3), before: null, creature: doll, spell: 0, born: 0, bonus: [], spent: { ap: 0, mp: 0 }, leaves: null, then: null, under: null, hp: 1200, max: 1200, casts: [] };
    const d = { ...start, last: 1, players: [{ ...start.players[0], mates: [mate] }, start.players[1]] } as unknown as Duel;
    expect(think(d, { ms: 400 }).some((a) => a.who === 1 && "spell" in a)).toBe(true);
  });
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
  it("lays its traps and its glyphs, shields itself and takes AP or MP away", () => {
    let traps = 0, glyphs = 0, shields = 0, taken = 0;
    // Sram, Féca, Énutrof, Xélor, Iop.
    for (const c of [4, 1, 3, 5, 8]) {
      let d = duel(hero(c), hero(11, { life: 9000 }), by(5));
      for (let i = 0; i < 3 && d.over === null; i++) {
        const roll = luck(i + 21);
        for (const a of think(d, { ms: 600 })) {
          if (!unitOf(d, a.who) || d.over !== null) continue;
          if ("walk" in a) { d = walkIn(d, a.who, a.walk)?.duel ?? d; continue; }
          const s = spellIn(d, a.who, a.spell)!;
          if (refusalIn(d, a.who, s, a.aim) !== null) continue;
          const r = castIn(d, a.who, s, a.aim, roll);
          if (r.duel.traps.length > d.traps.length) traps++;
          if (s.glyphs.length) glyphs++;
          for (const n of r.event.notes) { if (n.kind === "shield") shields++; if ((n.kind === "ap" || n.kind === "mp") && n.n < 0) taken++; }
          d = r.duel;
        }
        d = endTurn(endTurn(d));
      }
    }
    expect([traps > 0, glyphs > 0, shields > 0, taken > 0]).toEqual([true, true, true, true]);
  }, 60000);
  it("heals itself when it is hurt, and lets it be when it is not", () => {
    const heals = (hp: number) => {
      const d = duel(hero(7), hero(11, { life: 9000 }), by(9));
      const start = { ...d, players: [{ ...d.players[0], hp }, d.players[1]] } as Duel;
      return perform(start, think(start, { ms: 2000 }), luck(5)).players[0].hp - hp;
    };
    // Plenty of time to think: the whole suite runs at once on a busy machine.
    expect(heals(1200)).toBeGreaterThan(0);
    expect(heals(3500)).toBe(0);
  }, 20_000);
  it("does not see the traps of the other side, and walks into them", () => {
    const sram = hero(4);
    const trap = sram.spells.find((s) => s.trap && s.name[0] === "Piège Sournois")!;
    const d = duel(hero(8), sram, by(6));
    // Every way out is trapped: it goes all the same.
    const wall = [by(2), by(1, 1), by(1, -1), by(0, 2), by(0, -2), by(-1, 1), by(-1, -1), by(-2)].map((c, n) => ({ n: n + 1, spell: trap.id, at: c, kind: trap.trap!, seat: 1 as const }));
    const start: Duel = { ...d, traps: wall, last: 9 };
    const acts = think(start, { ms: 300 });
    expect(acts).toEqual(expect.arrayContaining([expect.objectContaining({ walk: expect.anything() })]));
    expect(perform(start, acts, luck(3)).traps.length).toBeLessThan(wall.length);
  });
  it("walks around its own traps and out of the glyphs of the other side", () => {
    const feca = hero(1);
    const ground = castIn(newDuel({ heroes: [hero(9), feca], cells: [A, by(7)], walls: new Set(), first: 1 }), heroId(1), feca.spells.find((s) => s.name[0] === "Vallée")!, by(1), null).duel;
    const d = { ...ground, playing: 0 as const, players: [ground.players[0], { ...ground.players[1], spent: { ap: 0, mp: 0 } }] } as Duel;
    expect(d.grounds.length).toBeGreaterThan(0);
    const end = perform(d, think(d, { ms: 400 }), luck(4));
    expect(end.over !== null || !onGround(end.grounds[0], unitOf(end, heroId(0))!.at)).toBe(true);
  });
});
