import { describe, expect, it } from "vitest";
import type { Attacker } from "./damage";
import { castIn, endTurn, foesOf, friendsOf, heroId, newDuel, passTurn, sideOf, unitOf, unitsOf, veiled, walkIn, type Duel, type Hero } from "./duel";
import { think } from "./brain";
import { at, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";
import { steadyClock } from "./steady-clock";

steadyClock();

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const atk = (p: Partial<Attacker> = {}): Attacker => ({ chars: five(300), power: 100, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200, ...p });
const sheet = (p: Partial<Sheet> = {}): Sheet => ({ ap: 11, mp: 5, range: 2, crit: 0, summons: 3, life: 3000, init: 100, atk: atk(), res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID, ...p });
const hero = (cls: number, p: Partial<Sheet> = {}): Hero => ({ cls: String(cls), sheet: sheet(p), spells: spellsOf(cls) });
const [FECA, OSA, SRAM, ENI, IOP, SACRI] = [1, 2, 4, 7, 8, 11];
const A = at(2, 10);
const by = (dx: number, dy = 0): Cell => ({ x: A.x + dx, y: A.y + dy });
const half = () => 0.5;
const spell = (h: Hero, name: string) => { const s = h.spells.find((x) => x.name[0] === name); if (!s) throw new Error(name); return s; };
/** Two against two: seats 0 and 2 on one side, 1 and 3 on the other. */
const four = (l: Hero[], cells: Cell[] = [A, by(4), by(0, 1), by(4, 1)], first: number | undefined = 0): Duel => newDuel({ heroes: l, cells, walls: new Set(), first });
const down = (d: Duel, seat: number, hp: number): Duel => ({ ...d, players: d.players.map((t, i) => (i === seat ? { ...t, hp } : t)) });
const turns = (d: Duel, n: number) => { const l = [d.playing]; for (let i = 0; i < n; i++) { d = endTurn(d); l.push(d.playing); } return l; };

describe("a fight between teams", () => {
  it("seats the players one side after the other", () => {
    const d = four([hero(IOP), hero(IOP), hero(IOP), hero(IOP)]);
    expect([0, 1, 2, 3].map(sideOf)).toEqual([0, 1, 0, 1]);
    expect(friendsOf(d, 0).map((u) => u.id)).toEqual([heroId(0), heroId(2)]);
    expect(foesOf(d, 0).map((u) => u.id)).toEqual([heroId(1), heroId(3)]);
  });
  it("plays the sides in turns, the quickest of each first", () => {
    const quick = (n: number) => hero(IOP, { init: n });
    const d = four([quick(100), quick(200), quick(400), quick(300)], undefined, undefined);
    const e = newDuel({ heroes: d.players.map((p) => p.hero), cells: d.players.map((p) => p.at), walls: new Set() });
    expect(turns(e, 4)).toEqual([2, 3, 0, 1, 2]);
    expect(endTurn(endTurn(endTurn(e))).turn).toBe(1);
    expect(endTurn(endTurn(endTurn(endTurn(e)))).turn).toBe(2);
  });
  it("gives AP and MP back to the one who played, not to its teammate", () => {
    const s = hero(SACRI);
    let d = castIn(four([s, hero(IOP), hero(IOP), hero(IOP)], [A, by(1), by(0, 5), by(5, 5)]), heroId(0), spell(s, "Absorption"), by(1), half).duel;
    d = endTurn(d);
    expect(unitOf(d, heroId(0))!.ap).toBe(11);
    const tired: Duel = { ...d, players: d.players.map((p, i) => (i % 2 ? { ...p, spent: { ap: 4, mp: 0 } } : p)) };
    expect([1, 3].map((i) => unitOf(endTurn(tired), heroId(i))!.ap)).toEqual([11, 7]);
  });
  it("goes on until everybody of a side is down, without the turns of those who fell", () => {
    const s = hero(SACRI);
    let d = down(four([s, hero(IOP), hero(IOP), hero(IOP)], [A, by(1), by(0, 5), by(5, 5)]), 1, 1);
    const r = castIn(d, heroId(0), spell(s, "Absorption"), by(1), half);
    expect(r.duel.over).toBeNull();
    expect(r.event.dead).toEqual([heroId(1)]);
    expect(unitOf(r.duel, heroId(1))).toBeUndefined();
    expect(turns(r.duel, 3)).toEqual([0, 2, 3, 0]);
    d = { ...down(r.duel, 3, 1), players: down(r.duel, 3, 1).players.map((p, i) => (i === 3 ? { ...p, at: by(1) } : p)) };
    expect(castIn(d, heroId(0), spell(s, "Absorption"), by(1), half).duel.over).toBe(0);
  });
  it("takes away the summons, traps and glyphs of who falls", () => {
    const o = hero(OSA), s = hero(SACRI);
    let d = castIn(four([o, s, hero(IOP), hero(IOP)], [A, by(1), by(0, 5), by(5, 5)]), heroId(0), spell(o, "Tofu"), by(0, 1), half).duel;
    expect(unitsOf(d).some((u) => u.mate)).toBe(true);
    d = castIn(down(endTurn(d), 0, 1), heroId(1), spell(s, "Absorption"), A, half).duel;
    expect(unitsOf(d).map((u) => u.id)).toEqual([heroId(1), heroId(2), heroId(3)]);
  });
  it("passes on when a poison kills who was about to play", () => {
    const d0 = down(four([hero(IOP), hero(IOP), hero(IOP), hero(IOP)]), 1, 5);
    const d: Duel = { ...d0, active: [{ who: heroId(1), seat: 0, stat: "poison", value: 50, turns: 2, wait: 0, spell: 1, n: 0 }] };
    const r = passTurn(d);
    expect(r.duel).toMatchObject({ playing: 2, turn: 1, over: null });
  });
  it("heals and boosts a teammate, and spares it from the blows", () => {
    const e = hero(ENI), i = hero(IOP);
    const d = down(four([e, i, i, i], [A, by(6), by(2), by(6, 2)]), 2, 1000);
    expect(unitOf(castIn(d, heroId(0), spell(e, "Mot Interdit"), by(2), half).duel, heroId(2))!.hp).toBeGreaterThan(1000);
    // Puissance: on the caster or a teammate.
    const p = castIn(four([i, i, i, i], [A, by(6), by(1), by(6, 2)]), heroId(0), spell(i, "Puissance"), by(1), half).duel;
    expect(unitOf(p, heroId(2))!.atk.power + unitOf(p, heroId(0))!.atk.power).toBeGreaterThan(200);
  });
  it("keeps a bonus until the caster plays again, whoever has it", () => {
    const d0 = four([hero(IOP), hero(IOP), hero(IOP), hero(IOP)]);
    const d: Duel = { ...d0, active: [{ who: heroId(2), seat: 0, stat: "power", value: 100, turns: 1, wait: 0, spell: 1, n: 0 }] };
    const seen: number[] = [];
    let n = d;
    for (let i = 0; i < 4; i++) { n = endTurn(n); seen.push(unitOf(n, heroId(2))!.atk.power); }
    expect(seen).toEqual([200, 200, 200, 100]);
  });
  it("shows a trap to the teammates, not to the others, and it spares them", () => {
    const s = hero(SRAM);
    const d = castIn(four([s, hero(IOP), hero(IOP), hero(IOP)], [A, by(6), by(0, 3), by(6, 3)]), heroId(0), spell(s, "Piège Sournois"), by(3), half).duel;
    expect([veiled(d, 0).traps.length, veiled(d, 1).traps.length]).toEqual([1, 0]);
    const w = walkIn({ ...d, playing: 3, players: d.players.map((p, i) => (i === 3 ? { ...p, at: by(3, 1) } : p)) }, heroId(3), by(3), half)!;
    expect(w.notes).toEqual(expect.arrayContaining([expect.objectContaining({ id: heroId(3), kind: "hurt" })]));
  });
  it("hurts everyone of the other side in a zone, and pushes any of them", () => {
    const i = hero(IOP);
    const wide = i.spells.filter((s) => s.hits.some((h) => h.shape !== 80 && h.p1 > 0) && s.level <= 200);
    const both = wide.some((s) => { const d = four([i, i, i, i], [A, by(2), by(0, 5), by(2, 1)]); try { return castIn(d, heroId(0), s, by(2), half).event.hurt.length === 2; } catch { return false; } });
    expect(both).toBe(true);
  });
});

describe("the computer in a team", () => {
  const play = (d: Duel, ms = 300) => think(d, { ms }).reduce((x, a) => ("walk" in a ? (walkIn(x, a.who, a.walk)?.duel ?? x) : castIn(x, a.who, unitOf(x, a.who)!.spells.find((s) => s.id === a.spell)!, a.aim, half).duel), d);
  it("plays for each seat, against the other side only", () => {
    let d = four([hero(IOP), hero(SACRI), hero(ENI), hero(FECA)], [A, by(5), by(0, 2), by(5, 2)]);
    // Counted blow by blow: a Sacrieur heals its side and raises its life, shields take their share, and a Féca may only lay its glyphs. The life left says little.
    const struck = [0, 0];
    for (let i = 0; i < 4; i++) {
      const { playing } = d;
      const side = sideOf(playing);
      let own = 0;
      d = think(d, { ms: 1000 }).reduce((x, a) => {
        if ("walk" in a) return walkIn(x, a.who, a.walk)?.duel ?? x;
        const r = castIn(x, a.who, unitOf(x, a.who)!.spells.find((s) => s.id === a.spell)!, a.aim, half);
        // Its own summons may be caught in an area or shaken by a push, that is no blow to its team. Neither is a mate the enemy is thrown against.
        for (const h of r.event.hurt) if (unitOf(x, h.id)!.mate && sideOf(unitOf(x, h.id)!.seat) === side) continue; else if (sideOf(unitOf(x, h.id)!.seat) === side) own += h.n - h.push; else struck[side] += h.n;
        return r.duel;
      }, d);
      expect(own).toBe(0);
      expect(d.players[playing].spent.ap).toBeGreaterThanOrEqual(8);
      d = endTurn(d);
    }
    // Both sides strike the other one, even when one of the two teammates only protects.
    expect(Math.min(...struck)).toBeGreaterThan(300);
  });
  it("finishes the enemy that is about to fall", () => {
    // The same enemy twice, as close one as the other: the weak one goes first.
    const i = hero(IOP);
    const d = down(four([i, hero(SACRI), hero(IOP), hero(SACRI)], [A, by(2), by(-3), by(0, 2)]), 3, 500);
    expect(unitOf(play(d, 2500), heroId(3))).toBeUndefined();
  });
  it("heals a teammate in danger", () => {
    const e = hero(ENI);
    const d = down(four([e, hero(IOP), hero(IOP), hero(IOP)], [A, by(9), by(2), by(9, 1)]), 2, 700);
    // Plenty of time to think: the whole suite runs at once on a busy machine.
    expect(unitOf(play(d, 2000), heroId(2))!.hp).toBeGreaterThan(700);
  }, 20_000);
});
