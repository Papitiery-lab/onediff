import { describe, expect, it } from "vitest";
import type { Move } from "../spell-damage";
import { boosted, nextTurn, per, type Active } from "./bonus";
import { spellHit, type Attacker } from "./damage";
import { at, type Cell } from "./grid";
import { play, seenBy, seenByPlayer, type Laid, type Places } from "./moves";
import { creatureSpellsOf, familiesOf, gets, isUsable, spellsOf } from "./spells";
import { arrive, creatureOf, leave, nextRound, plan, slotsUsed, standing, TREE, worthOf, type Ally } from "./summons";

const ME = at(3, 12);
const go = (dx: number, dy = 0): Cell => ({ x: ME.x + dx, y: ME.y + dy });
const atk: Attacker = { chars: per((e) => (e === "air" ? 800 : 100)), power: 100, damage: 20, elementDamage: per((e) => (e === "air" ? 40 : 0)), critDamage: 30, spellPct: 15, weaponPct: 0, meleePct: 10, rangedPct: 10, finalPct: 5, pushDamage: 60, level: 200 };
const by = { atk, life: 4000, mp: 6, crit: 40, range: 3 };
const spell = (cls: number, name: string) => spellsOf(cls).find((s) => s.name[0] === name)!;
const NONE = () => false;
const summon = (cls: number, name: string, allies: Ally[], c: Cell, turn = 1, room = 9, busy: (c: Cell) => boolean = NONE) => {
  const s = spell(cls, name);
  const p = plan(s.summon!.rows, ME, c, standing(allies, turn), (x) => busy(x) || allies.some((a) => a.at.x === x.x && a.at.y === x.y), room);
  return p && typeof p !== "string" ? arrive(allies, p, { spell: s.id, turn, bonus: [], summoning: s.summon! }) : p;
};

describe("what a summon is worth", () => {
  it("takes its share of the summoner's characteristics", () => {
    const tofu = worthOf(creatureOf(8070, 3)!, by);
    // Half of the 1050 life points of level 200: the Vitality of the summoner is not shared.
    expect(tofu).toMatchObject({ life: 525, ap: 4, mp: 8, crit: 20 });
    expect(tofu.atk).toMatchObject({ power: 50, damage: 10, critDamage: 15, pushDamage: 30, spellPct: 0, rangedPct: 0 });
    expect(tofu.atk.chars.air).toBe(400);
    expect(tofu.atk.elementDamage.air).toBe(20);
    // What it does not take stays at zero, and the summoner's final damage is not handed down.
    expect(tofu.atk.chars.earth).toBe(0);
    expect(tofu.atk.finalPct).toBeUndefined();
  });
  it("has characteristics for every creature a spell brings", () => {
    const all = Array.from({ length: 20 }, (_, i) => spellsOf(i + 1)).flat().filter((s) => s.summon);
    expect(all.length).toBeGreaterThan(80);
    for (const s of all) for (const r of [...s.summon!.rows, ...(s.summon!.then ? [s.summon!.then] : [])]) expect(creatureOf(r.id, r.rank), `${s.name[0]} ${r.id}`).not.toBeNull();
  });
  it("strikes with its own spells", () => {
    const [beak] = creatureSpellsOf(creatureOf(8070, 3)!.spells);
    const none = { resistPct: per(() => 0), resistFlat: per(() => 0) };
    const tofu = worthOf(creatureOf(8070, 3)!, by).atk;
    const own = spellHit(beak.hits, false, tofu, none)!;
    expect(own.min).toBeGreaterThan(0);
    expect(own.avg).toBeLessThan(spellHit(beak.hits, false, atk, none)!.avg);
  });
  it("copies the caster for a double", () => {
    expect(worthOf(creatureOf(0, 0)!, by)).toMatchObject({ life: 4000, mp: 6, ap: 0 });
  });
});

describe("placing summons", () => {
  it("fills the slots the game counts", () => {
    const one = summon(2, "Tofu", [], go(1)) as Ally[];
    expect(slotsUsed(one)).toBe(1);
    expect(slotsUsed(summon(2, "Ventritofu", one, go(-1)) as Ally[])).toBe(3);
    expect(summon(2, "Craquolosse", one, go(-1), 1, 2)).toBe("summons");
    expect(summon(2, "Tofu", one, go(1))).toBeNull();
    // Gear can take summons away: those that do not count still come.
    expect(summon(4, "Double", [], go(1), 1, -2)).toHaveLength(1);
  });
  it("moves the one that must stay alone", () => {
    const a = summon(5, "Cadran de Xélor", [], go(1)) as Ally[];
    const b = summon(5, "Cadran de Xélor", a, go(2)) as Ally[];
    expect(b).toHaveLength(1);
    expect(b[0].at).toEqual(go(2));
  });
  it("allows three bombs", () => {
    let l: Ally[] = [];
    for (const n of [1, 2, 3]) l = summon(13, "Explobombe", l, go(n)) as Ally[];
    expect(l).toHaveLength(3);
    expect(summon(13, "Tornabombe", l, go(4))).toBe("bombs");
  });
  it("turns a tree into a doll, and back when the doll goes", () => {
    expect(summon(10, "La Folle", [], go(3))).toBe("tree");
    const tree = summon(10, "Arbre", [], go(3)) as Ally[];
    const young = summon(10, "La Folle", tree, go(3)) as Ally[];
    const grown = summon(10, "La Folle", tree, go(3), 2) as Ally[];
    expect([young[0].creature.rank, grown[0].creature.rank]).toEqual([5, 6]);
    expect(summon(10, "Influence Végétale", tree, go(3))).toBe("leaf");
    const back = leave([{ ...grown[0], at: go(4) }], [grown[0].n]);
    expect(back.map((a) => [a.creature.id, a.at])).toEqual([[TREE, go(4)]]);
  });
  it("sows one summon on each free cell of the zone", () => {
    const taken = go(1);
    const l = summon(12, "Bambouseraie", [], ME, 1, 0, (c) => (c.x === taken.x && c.y === taken.y)) as Ally[];
    expect(l.length).toBeGreaterThan(8);
    expect(l.some((a) => a.at.x === taken.x && a.at.y === taken.y)).toBe(false);
    expect(new Set(l.map((a) => a.n)).size).toBe(l.length);
  });
  it("lets summons go or change when their time is up", () => {
    const double = summon(4, "Double", [], go(1)) as Ally[];
    expect(nextRound(double, 2).allies).toHaveLength(1);
    expect(nextRound(double, 3)).toMatchObject({ allies: [], gone: [{ into: null }] });
    const doll = summon(10, "La Folle Transmutée", [], go(1)) as Ally[];
    expect(nextRound(doll, 4).allies[0].creature.id).toBe(TREE);
  });
});

describe("summons and movements", () => {
  const places = (p: Partial<Places> = {}): Places => ({ me: ME, dummy: go(4), walls: new Set(), meBefore: null, dummyBefore: null, carried: false, allies: [{ n: 1, at: go(2), before: null }], ...p });
  const mv = (kind: Move["kind"], o: Partial<Move> = {}): Move => ({ kind, cells: 0, shape: 80, p1: 0, p2: 0, enemy: true, ally: true, caster: "", fromCaster: false, before: false, when: "", ...o });
  it("swaps places with a summon", () => {
    const r = play([mv("swap")], places(), go(2));
    expect([r.me, r.allies[0].at]).toEqual([go(2), ME]);
  });
  it("leaves summons alone when the spell is only for enemies", () => {
    expect(play([mv("push", { cells: 2, ally: false })], places(), go(2)).allies[0].at).toEqual(go(2));
  });
  it("stops the dummy against a summon", () => {
    const r = play([mv("push", { cells: 3 })], places({ dummy: go(1) }), go(1));
    expect([r.dummy, r.crash]).toEqual([go(1), 3]);
  });
  it("plays from the summon, then gives the board back to the player", () => {
    const p = places();
    const r = seenByPlayer(1, play([mv("push", { cells: 2 })], seenBy(1, p), go(4)));
    expect([r.me, r.dummy, r.allies]).toEqual([ME, go(6), [{ n: 1, at: go(2), before: null }]]);
    const s = seenByPlayer(1, play([mv("swap")], seenBy(1, p), ME));
    expect([s.me, s.allies[0].at]).toEqual([go(2), ME]);
  });
  it("sets the player's traps off", () => {
    const trap = spell(4, "Piège Sournois");
    const laid: Laid = { n: 1, spell: trap.id, at: go(3), kind: trap.trap! };
    const r = seenByPlayer(1, play([mv("jump")], seenBy(1, places({ traps: [laid] })), go(3)));
    expect(r.traps).toEqual([]);
    expect(r.sprung[0].by).toBe(1);
  });
});

describe("spell list with summons", () => {
  it("files summoning spells under their own family", () => {
    const s = spell(2, "Tofu");
    expect([s.status, familiesOf(s), s.hiddenDamage]).toEqual(["summon", ["summon"], false]);
    expect(isUsable(s)).toBe(true);
  });
  it("keeps gifts for the summons apart from the caster's bonuses", () => {
    // 1 AP for a player, 2 for a summon.
    const s = spell(2, "Piqûre Motivante");
    const ap = [...s.buffs, ...s.gifts].filter((b) => b.stat === "ap");
    expect(ap.map((b) => [b.min, gets(s, b, 0, [0, 1])])).toEqual([[1, [0]], [2, [1]]]);
  });
  it("wears bonuses off turn after turn", () => {
    const b: Active = { who: 1, stat: "power", value: 100, turns: 2, wait: 0, spell: 1, n: 0 };
    expect(boosted(atk, [b]).power).toBe(200);
    expect(nextTurn(nextTurn([b]))).toEqual([]);
  });
});
