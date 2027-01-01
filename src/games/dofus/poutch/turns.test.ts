import { describe, expect, it } from "vitest";
import { think } from "./brain";
import type { Held } from "./duel";
import { castIn, heroId, newDuel, passTurn, stepTurn, turnsOf, unitOf, type Duel, type Hero } from "./duel";
import { at, TRAINING, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf } from "./spells";
import { creatureOf } from "./summons";
import { castOn, roundOn, type Training } from "./training";
import { steadyClock } from "./steady-clock";

steadyClock();

const five = (n: number) => ({ neutral: n, earth: n, fire: n, water: n, air: n });
const sheet: Sheet = { ap: 20, mp: 5, range: 2, crit: 0, summons: 6, life: 3000, init: 100, atk: { chars: five(300), power: 100, damage: 0, elementDamage: five(0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, pushDamage: 0, level: 200 }, res: { pct: five(0), flat: five(0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };
const [OSA, IOP] = [2, 8];
const hero = (cls: number): Hero => ({ cls: String(cls), sheet, spells: spellsOf(cls) });
const A = at(6, 10);
const by = (x: number, y = 0): Cell => ({ x: A.x + x, y: A.y + y });
const named = (h: Hero, name: string) => h.spells.find((s) => s.name[0] === name)!;
const osa = hero(OSA);
const two = (): Duel => ["Tofu", "Bouftou"].reduce((d, name, i) => castIn(d, 0, named(osa, name), by(0, i ? -1 : 1), () => 0.5).duel, newDuel({ heroes: [osa, hero(IOP)], cells: [A, by(5)], walls: new Set(), first: 0 }));

describe("the turns of the summons", () => {
  it("come right after the one of their summoner, the last one called first", () => {
    const d = two();
    const ids = turnsOf(d, 0).map((u) => u.id);
    expect(turnsOf(d, 0).map((u) => u.mate!.creature.name[0])).toEqual(["Bouftou", "Tofu"]);
    const seen: [number, number | undefined][] = [];
    let n = d;
    for (let i = 0; i < 4; i++) { n = stepTurn(n).duel; seen.push([n.playing, n.acting]); }
    expect(seen).toEqual([[0, ids[0]], [0, ids[1]], [1, undefined], [0, undefined]]);
    expect(n.turn).toBe(2);
  });
  it("go by when the whole turn is passed", () => {
    expect(passTurn(two()).duel).toMatchObject({ playing: 1, turn: 1 });
    expect(passTurn(two()).duel.acting).toBeUndefined();
  });
  it("hurt a summon by its poison when its own turn starts, not when its master ends", () => {
    const d = two();
    const [a, b] = turnsOf(d, 0);
    const sick: Duel = { ...d, active: [...d.active, { who: b.id, stat: "poison", value: 50, turns: 3, wait: 0, spell: 1, n: 0, seat: 1 } as Held] };
    const first = stepTurn(sick).duel;
    expect([first.acting, unitOf(first, b.id)!.hp]).toEqual([a.id, b.hp]);
    const second = stepTurn(first).duel;
    expect([second.acting, unitOf(second, b.id)!.hp]).toEqual([b.id, b.hp - 50]);
  });
  it("go on to the next one when a summon falls at the start of its turn, or during it", () => {
    const d = two();
    const [a, b] = turnsOf(d, 0);
    const dying: Duel = { ...d, active: [...d.active, { who: a.id, stat: "poison", value: 9999, turns: 3, wait: 0, spell: 1, n: 0, seat: 1 } as Held] };
    expect(stepTurn(dying).duel.acting).toBe(b.id);
    const gone: Duel = { ...stepTurn(d).duel, players: d.players.map((p) => ({ ...p, mates: p.mates.filter((m) => m.n !== a.id) })) };
    expect(stepTurn(gone).duel.acting).toBe(b.id);
  });
  it("are for the creatures that have one in the game", () => {
    const idle = (id: number) => [1, 2, 3, 4, 5, 6].map((r) => creatureOf(id, r)).find((c) => c)!.idle ?? false;
    // Bombs, a tree, a bamboo, a vial.
    expect([3112, 3113, 3114, 5894, 5846, 7371].map((id) => idle(id))).toEqual(Array(6).fill(true));
    // A Tofu, a Lapino, an Arakne, a turret.
    expect([8070, 7370, 246, 5837].map((id) => idle(id))).toEqual(Array(4).fill(false));
  });
  it("are thought out one at a time by the computer", () => {
    const d = { ...two(), players: two().players.map((p, i) => (i ? p : { ...p, spent: { ap: 20, mp: 0 } })) };
    expect(think(d, { ms: 150, alone: true }).every((a) => a.who === heroId(0))).toBe(true);
    const next = stepTurn(d).duel;
    const acts = think(next, { ms: 400 });
    expect(acts.length).toBeGreaterThan(0);
    expect(acts.every((a) => a.who === next.acting)).toBe(true);
  });
  it("come in the training too, before the dummy lets its own go by", () => {
    const t: Training = { cls: "osamodas", sheet, spells: osa.spells, field: TRAINING, walls: new Set(), me: A, dummy: by(5), trail: { meBefore: null, dummyBefore: null, carried: false }, turn: 1, spent: { ap: 0, mp: 0 }, active: [], traps: [], allies: [], casts: [], res: { pct: five(0), flat: five(0), push: 0 }, grounds: [], later: [] };
    const born = { ...t, ...castOn(t, 0, named(osa, "Tofu"), by(0, 1)).after };
    const first = roundOn(born);
    expect([first.acting, first.after.turn]).toEqual([born.allies[0].n, 1]);
    const back = roundOn({ ...born, ...first.after, acting: first.acting });
    expect([back.acting, back.after.turn]).toEqual([undefined, 2]);
  });
});
