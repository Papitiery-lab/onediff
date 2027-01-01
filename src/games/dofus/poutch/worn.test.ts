import { describe, expect, it } from "vitest";
import passives from "../data/passives.json";
import type { Attacker } from "./damage";
import { castIn, heroId, newDuel, passTurn, refusalIn, strikeIn, unitOf, walkIn, type Duel } from "./duel";
import { WORN } from "./duel-worn";
import { at, dist, key, same, type Cell } from "./grid";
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
  it("Ivoire: one attack out of five does half, told beforehand", () => {
    const lost = (worn: number[]) => {
      let d = fight(worn);
      return Array.from({ length: 11 }, () => { d = passTurn(d).duel; const was = me(d).hp; const s = them(d).spells.find((x) => x.name[0] === "Pression")!; const told = strikeIn(d, them(d), s, me(d).at).hits[0].normal!.avg; d = hit(d, heroId(1)); const n = was - me(d).hp; d = passTurn(d).duel; expect(Math.abs(told - n)).toBeLessThanOrEqual(told * 0.1 + 1); return n; });
    };
    const [plain, soft] = [lost([]), lost([7115])];
    expect(plain[0]).toBeGreaterThan(10);
    expect(soft.map((n, i) => Math.round((n / plain[i]) * 10) / 10)).toEqual([1, 1, 1, 1, 0.5, 1, 1, 1, 1, 0.5, 1]);
  });
  it("Cacao: struck from afar with an enemy beside, a shield when its turn comes", () => {
    const cra = { cls: "9", sheet: { ...sheet, range: 6 }, spells: spellsOf(9) };
    const shot = cra.spells.find((s) => s.hits.length && !s.moves.length && s.range.min <= 3 && s.range.max >= 3 && s.ap <= 4)!;
    const go = (beside: Cell) => {
      // Two against two: one stands beside, the other shoots from three cells away.
      const d = newDuel({ heroes: [{ cls: "8", sheet, spells: spellsOf(8), worn: [20987] }, { cls: "8", sheet, spells: spellsOf(8) }, { cls: "8", sheet, spells: spellsOf(8) }, cra], cells: [A, beside, by(0, 5), by(3)], walls: new Set(), first: 3 });
      const r = castIn(d, heroId(3), shot, A, null).duel;
      expect(me(r).hp).toBeLessThan(4000);
      expect(me(r).shield).toBe(0);
      let n = r;
      while (n.playing !== 0) n = passTurn(n).duel;
      return me(n).shield;
    };
    expect(go(by(0, 1))).toBe(70);
    expect(go(by(0, 4))).toBe(0);
  });
  it("Forgelave: a shield for each kind of move or push an enemy inflicts, once a turn", () => {
    const seen = new Set<string>();
    let casts = 0;
    for (let c = 1; c <= 21; c++) for (const s of spellsOf(c)) for (const [away, wall] of [[1, true], [3, false]] as const) {
      const d = newDuel({ heroes: [{ cls: String(c), sheet: { ...sheet, ap: 40, range: 3 }, spells: spellsOf(c) }, { cls: "8", sheet, spells: spellsOf(8), worn: [19398] }], cells: [A, by(away)], walls: new Set(wall ? [key(by(away + 1))] : []), first: 0 });
      if (refusalIn(d, 0, s, by(away))) continue;
      const r = castIn(d, 0, s, by(away), null);
      const x = them(r.duel);
      if (!x) continue;
      const got = (r.duel.deeds?.[1]?.now ?? []).length;
      const crash = r.event.hurt.some((h) => h.id === x.id && h.push > 0);
      const went = !same(x.at, by(away)) || x.on !== null;
      casts++;
      if (went) expect([s.name[0], got > 0]).toEqual([s.name[0], true]);
      if (crash) expect([s.name[0], got > 0]).toEqual([s.name[0], true]);
      if (got) for (const w of r.duel.deeds![1].now) seen.add(["crash", "shift", "port", "carry"][w - 193981]);
      if (got) { expect([s.name[0], new Set(r.duel.deeds![1].now).size]).toEqual([s.name[0], got]); expect(passTurn(r.duel).duel.deeds![1].now).toEqual([]); }
    }
    expect(casts).toBeGreaterThan(200);
    expect([...seen].sort()).toEqual(["carry", "crash", "port", "shift"]);
  }, 30_000);
  const poisons = (d: Duel) => d.active.filter((a) => a.who === heroId(1) && a.stat === "poison");
  it("Ébène: a poison once it struck close and from afar in the same turn, every other turn", () => {
    const near = hit(hit(fight([7114])));
    expect(poisons(near)).toHaveLength(0);
    // From two cells away, then beside.
    const far = hit(fight([7114], by(2)));
    const both = hit(walkIn(far, 0, by(1))!.duel);
    expect([me(both).atk.meleePct, me(both).atk.rangedPct]).toEqual([2, 2]);
    expect(poisons(both)).toHaveLength(0);
    const after = hit(both);
    expect(poisons(after)[0]).toMatchObject({ turns: 2, value: 16 });
    expect(poisons(hit(after)).reduce((n, a) => n + a.value, 0)).toBe(16);
    expect(them(passTurn(after).duel).hp).toBe(them(after).hp - 16);
  });
  it("Amour d’Helséphine heals the friends around, once a turn for its blows", () => {
    const four = newDuel({ heroes: [[32118], [], [], []].map((w) => ({ cls: "8", sheet, spells: spellsOf(8), worn: w })), cells: [A, by(1), by(-2), by(9)], walls: new Set(), first: 0 });
    const d = { ...four, players: four.players.map((p, i) => (i === 2 ? { ...p, hp: 1000 } : p)) };
    const once = hit(d);
    expect(unitOf(once, heroId(2))!.hp).toBe(1240);
    expect(unitOf(hit(once), heroId(2))!.hp).toBe(1240);
    expect(me(once).hp).toBe(me(d).hp);
  });
  it("Ponctualité d’Henual: one AP once teleported, once a turn", () => {
    const d = fight([32119], by(6));
    const leap = me(d).spells.find((x) => x.name[0] === "Bond")!;
    const jumped = castIn(d, 0, leap, by(3), null).duel;
    expect(me(jumped).at).toEqual(by(3));
    expect(me(jumped).ap).toBe(12 - leap.ap + 1);
    expect(me(walkIn(d, 0, by(3))!.duel).ap).toBe(12);
    // Nothing moved it: back to where it was, without an AP. Teleported last turn: it stays.
    const walked = walkIn(d, 0, by(3))!.duel;
    const before = me(walked).before!;
    const back = round(walked);
    expect(me(back).at).toEqual(before);
    expect(me(back).ap).toBe(12);
    expect(me(round(jumped)).at).toEqual(by(3));
  });
  it("Audace de Dodge: beside itself with one MP, or in place when it cannot", () => {
    const d = fight([20365], by(6));
    const moved = passTurn(passTurn(d, () => 0).duel, () => 0).duel;
    expect(dist(me(moved).at, me(d).at)).toBe(1);
    expect(me(moved).mp).toBe(7);
    const walled: Duel = { ...d, walls: new Set([by(1), by(-1), by(0, 1), by(0, -1)].map(key)) };
    const stuck = passTurn(passTurn(walled, () => 0).duel, () => 0).duel;
    expect([me(stuck).at, me(stuck).mp, me(stuck).aid.flee]).toEqual([me(d).at, 6, 40]);
  });
  it("Bottes du Cul Botté push whoever is beside, a wall hurting them", () => {
    // The boots push when the turn starts too: put beside again to look at its end alone.
    const open: Duel = { ...fight([20364]), players: fight([20364]).players.map((p, i) => (i ? { ...p, at: by(1) } : p)) };
    expect(them(passTurn(open).duel).at).toEqual(by(3));
    const walled: Duel = { ...open, walls: new Set([key(by(2))]) };
    const hurt = passTurn(walled).duel;
    expect(them(hurt).at).toEqual(by(1));
    expect(them(hurt).hp).toBeLessThan(4000);
  });
  it("Droiture de Fallanster: 10 % less for who ends its turn in sight of an enemy", () => {
    const plain = hit(passTurn(fight([])).duel, heroId(1));
    const kept = hit(passTurn(fight([20357])).duel, heroId(1));
    expect(me(kept).hp).toBeGreaterThan(me(plain).hp);
    const hidden: Duel = { ...fight([20357], by(4)), walls: new Set([key(by(2))]) };
    expect(me(passTurn(hidden).duel).res.taken ?? 0).toBe(0);
    expect(me(round(fight([20357]))).res.taken ?? 0).toBe(0);
  });
  it("Pestilence de Corruption: a poison once back over 90 % of its life", () => {
    const start = fight([22412, 17078]);
    const low: Duel = { ...start, players: start.players.map((p, i) => (i ? p : { ...p, hp: 3500 })) };
    let d = hit(low);
    expect(poisons(d)).toHaveLength(0);
    // Dokoko heals 10 % every third turn.
    d = round(round(d));
    expect(me(d).hp).toBe(3900);
    expect(poisons(d)[0]).toMatchObject({ value: 18 });
    expect(poisons(round(fight([22412])))).toHaveLength(0);
  });
  it("Crocobur: hurts itself, then steals as much from who stands beside, and feeds those who strike them", () => {
    const d = fight([20353]);
    expect(me(d).hp).toBe(3985);
    const end = passTurn(d).duel;
    // Healed of half the steal; its own blood was eroded by a tenth.
    expect([them(end).hp, me(end).hp]).toEqual([3985, 3992]);
    expect(them(passTurn(fight([20353], by(2))).duel).hp).toBe(4000);
    const next = passTurn(end).duel;
    const low: Duel = { ...next, players: next.players.map((p, i) => (i ? p : { ...p, hp: 1000 })) };
    const plain = passTurn(passTurn(fight([])).duel).duel;
    const bare: Duel = { ...plain, players: plain.players.map((p, i) => (i ? p : { ...p, hp: 1000 })) };
    expect(me(hit(low)).hp).toBeGreaterThan(me(hit(bare)).hp);
  });
  it("Étreinte de Servitude: pulls who is lined up, and stands fast when nobody is beside", () => {
    expect(them(passTurn(fight([22429], by(3))).duel).at).toEqual(by(1));
    expect(me(passTurn(fight([22429], by(3))).duel).is.fixed).toBe(false);
    const alone = passTurn(fight([22429], by(4))).duel;
    expect([them(alone).at, me(alone).is.fixed]).toEqual([by(4), true]);
    expect(me(passTurn(alone).duel).is.fixed).toBe(false);
  });
  it("Prysmaru: hidden for its first turn, whatever it does, until it is hurt", () => {
    const d = fight([22019]);
    expect([me(d).is.hidden, me(hit(d)).is.hidden]).toEqual([true, true]);
    const theirs = passTurn(d).duel;
    expect(me(theirs).is.hidden).toBe(true);
    expect(me(hit(theirs, heroId(1))).is.hidden).toBe(false);
    expect(me(round(d)).is.hidden).toBe(false);
  });
  it("Prysmenvout: what lasts on it ends four turns sooner, once", () => {
    const base = newDuel({ heroes: [{ cls: "8", sheet, spells: spellsOf(8) }, { cls: "8", sheet, spells: spellsOf(8), worn: [22020] }], cells: [A, by(3)], walls: new Set(), first: 0 });
    const held = (n: number) => ({ ...base, active: [...base.active, { who: heroId(1), seat: 0, stat: "mp" as const, value: -1, turns: n, wait: 0, spell: 1, n: 0 }] });
    expect(them(passTurn(held(3)).duel).mp).toBe(6);
    expect(passTurn(held(6)).duel.active.find((a) => a.spell === 1)?.turns).toBe(2);
  });
  it("Balance-Fléau: steals resistances from who takes its AP or MP", () => {
    const kit = WORN[22444].cast!;
    const gave: [string, number, number | undefined][] = [];
    const d = fight([22444]);
    const k = { d, u: me(d), give: (s: string, n: number, _: number, o?: { to?: number }) => gave.push([s, n, o?.to]) } as never;
    const note = { id: 0, at: A, kind: "mp" as const, n: -2, spell: 1, by: "spell" as const };
    kit(k, { who: heroId(1), was: d, crit: 0, hurt: [], dead: [], notes: [note] });
    expect(gave).toEqual([["res", 2, undefined], ["res", -2, heroId(1)]]);
    kit(k, { who: 0, was: d, crit: 0, hurt: [], dead: [], notes: [note] });
    expect(gave).toHaveLength(2);
  });
  /** Two against one: the wearer and a friend beside it, an enemy three cells away. */
  const three = (worn: number[], friend: number[] = []) => newDuel({ heroes: [worn, [], friend].map((w) => ({ cls: "8", sheet, spells: spellsOf(8), worn: w })), cells: [A, by(3), by(0, 1)], walls: new Set(), first: 0 });
  it("Bouclier Miroir: the first blow of a friend goes on to the closest enemy, and enemies in sight lose range", () => {
    const strike = (d: Duel) => { const u = unitOf(d, heroId(2))!; return castIn(d, heroId(2), u.spells.find((x) => x.name[0] === "Pression")!, A, null).duel; };
    const plain = 4000 - me(strike(three([]))).hp;
    const d = strike(three([32115]));
    const left = 4000 - me(d).hp;
    expect(plain).toBeGreaterThan(0);
    expect(left / plain).toBeCloseTo(0.25, 1);
    expect(4000 - them(d).hp).toBeCloseTo(left * 3, -1);
    // Once a turn.
    expect(me(d).hp - me(strike(d)).hp).toBe(plain);
    const end = passTurn(three([32115])).duel;
    expect(them(end).range).toBe(-4);
  });
  it("Supprys: friends are healed more, while its own turn lasts", () => {
    const d = three([22021]);
    expect(unitOf(d, heroId(2))!.healed).toBe(10);
    expect(unitOf(passTurn(d).duel, heroId(2))!.healed).toBe(0);
  });
  it("Dorigami: friends who wear its twin share the damage, the Domakuro the shield", () => {
    expect(unitOf(hit(three([7112], [23408])), heroId(2))!.atk.damage).toBe(20);
    expect(unitOf(hit(three([7112])), heroId(2))!.atk.damage).toBe(0);
    expect(unitOf(passTurn(three([7112], [23237])).duel, heroId(2))!.shield).toBe(200);
  });
  it("leaves a fight without them as it was", () => { expect(fight([]).deeds).toBeUndefined(); expect(hit(fight([])).deeds).toBeUndefined(); });
});
