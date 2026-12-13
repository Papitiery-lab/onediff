import { describe, expect, it } from "vitest";
import { autoPlace, decodeTeam, encodeTeam, hexDistance, neighbors, toGlobal, toLocal } from "./board";
import { simulate, sumBonus, toSimUnit, type SimUnit } from "./sim";
import { activeTraits, parseTeam, suggestTeams, type BuilderChampion, type BuilderTrait } from "./team";

const unit = (over: Partial<SimUnit>): SimUnit => ({ id: "x", name: "X", icon: "", ability: null, side: "a", row: 4, col: 3, star: 1, hp: 600, armor: 30, mr: 30, ad: 60, ap: 0, as: 0.7, range: 1, mana: 0, startMana: 0, ...over });
const a = (over: Partial<SimUnit> = {}) => unit({ side: "a", row: 4, col: 3, ...over });
const b = (over: Partial<SimUnit> = {}) => unit({ side: "b", row: 3, col: 3, ...over });

describe("board", () => {
  it("measures hex distance on the offset rows", () => {
    expect(hexDistance({ row: 4, col: 3 }, { row: 3, col: 3 })).toBe(1);
    expect(hexDistance({ row: 0, col: 0 }, { row: 7, col: 6 })).toBeGreaterThanOrEqual(7);
    expect(neighbors({ row: 0, col: 0 }).length).toBe(2);
    expect(neighbors({ row: 3, col: 3 }).length).toBe(6);
  });
  it("converts team and board coordinates both ways", () => {
    expect(toGlobal("a", 0, 2)).toEqual({ row: 4, col: 2 });
    expect(toGlobal("b", 0, 2)).toEqual({ row: 3, col: 2 });
    expect(toLocal(3, 2)).toEqual({ side: "b", r: 0, c: 2 });
  });
  it("puts melee in front and archers behind, without overlaps", () => {
    const placed = autoPlace([{ id: "archer", range: 4 }, { id: "tank", range: 1 }, { id: "tank2", range: 1 }]);
    expect(placed.find((u) => u.champ === "tank")!.r).toBe(0);
    expect(placed.find((u) => u.champ === "archer")!.r).toBe(3);
    expect(new Set(placed.map((u) => `${u.r}:${u.c}`)).size).toBe(3);
  });
  it("round-trips a team through a link and accepts bare ids", () => {
    const units = [{ champ: "a", r: 1, c: 2, star: 2 as const, items: ["i1", "i2"] }];
    expect(decodeTeam(encodeTeam(units), new Set(["a"]), () => 1)).toEqual(units);
    expect(decodeTeam("a,zzz,a", new Set(["a"]), () => 1).map((u) => u.champ)).toEqual(["a"]);
  });
});

describe("simulate", () => {
  it("the sturdier, harder-hitting team wins", () => {
    const r = simulate([a({ hp: 1200, ad: 100 }), b()]);
    expect(r.winner).toBe("a");
    expect(r.events.some((e) => e.kind === "death" && e.unit === 1)).toBe(true);
  });
  it("is deterministic and symmetric", () => {
    const team = [a({ id: "1" }), a({ id: "2", row: 5, col: 2, range: 4, hp: 400 }), b({ id: "3" })];
    expect(simulate(team)).toEqual(simulate(team));
    expect(simulate([a({ hp: 900 }), b()]).winner).toBe("a");
    expect(simulate([a(), b({ hp: 900 })]).winner).toBe("b");
  });
  it("units walk to each other before hitting", () => {
    const far = simulate([a({ row: 7, col: 3, hp: 900 }), b({ row: 0, col: 3 })]);
    expect(far.winner).not.toBe("draw");
    const first = far.frames[0].pos[0];
    const later = far.frames[Math.min(10, far.frames.length - 1)].pos[0];
    expect(hexDistance(first, later)).toBeGreaterThan(0);
    expect(far.events.find((e) => e.kind === "death")!.t).toBeGreaterThan(3);
  });
  it("a long-range unit hits from afar without moving", () => {
    const r = simulate([a({ row: 6, col: 3, range: 6, ad: 400, as: 1 }), b({ row: 2, col: 3, hp: 300 })]);
    expect(r.winner).toBe("a");
    expect(r.frames[r.frames.length - 1].pos[0]).toEqual({ row: 6, col: 3 });
  });
  it("casts when the mana is full", () => {
    const r = simulate([a({ mana: 20, ad: 80, ability: "Boom" }), b({ hp: 5000 })]);
    expect(r.events.filter((e) => e.kind === "cast").length).toBeGreaterThan(0);
  });
  it("ends in a draw when nobody can hurt anybody", () => {
    expect(simulate([a({ ad: 0 }), b({ ad: 0 })]).winner).toBe("draw");
  });
  it("stars and items make a champion stronger", () => {
    const base = { id: "a", name: "A", icon: "", ability: null, stats: { hp: 500, damage: 50, attackSpeed: 0.8, armor: 20, magicResist: 20 } };
    const one = toSimUnit(base, { side: "a", row: 4, col: 3 });
    const three = toSimUnit(base, { side: "a", row: 4, col: 3, star: 3, bonus: sumBonus([{ Health: 300 }, { AS: 20, AD: 0.1 }]) });
    expect(three.hp).toBeGreaterThan(one.hp * 3);
    expect(three.ad).toBeGreaterThan(one.ad * 2);
    expect(three.as).toBeCloseTo(0.96);
    expect(toSimUnit({ ...base, stats: null }, { side: "b", row: 3, col: 3 }).hp).toBe(500);
  });
});

describe("team builder", () => {
  const ch = (id: string, traits: string[], cost = 1): BuilderChampion => ({ id, name: id, cost, icon: "", traits, stats: null, ability: null });
  const traits: BuilderTrait[] = [
    { id: "t1", name: "Arcanist", icon: "", tiers: [2, 4, 6], kind: "Class" },
    { id: "t2", name: "Solo", icon: "", tiers: [], kind: "Origin" },
  ];
  it("finds the highest tier reached and the next one", () => {
    const r = activeTraits([ch("a", ["Arcanist"]), ch("b", ["Arcanist", "Solo"]), ch("c", ["Arcanist"])], traits);
    const arc = r.find((x) => x.trait.name === "Arcanist")!;
    expect([arc.count, arc.tier, arc.next]).toEqual([3, 2, 4]);
    expect(r.find((x) => x.trait.name === "Solo")!.tier).toBe(1);
  });
  it("puts inactive traits last", () => {
    expect(activeTraits([ch("a", ["Arcanist"]), ch("b", ["Solo"])], traits)[0].trait.name).toBe("Solo");
  });
  it("reads a shared team, ignoring unknown and repeated ids", () => {
    expect(parseTeam("a,zzz,a,b", [ch("a", []), ch("b", [])], 10).map((c) => c.id)).toEqual(["a", "b"]);
  });
  it("suggests teams built around a trait", () => {
    const champs = [ch("a", ["Arcanist"]), ch("b", ["Arcanist"]), ch("c", ["Arcanist"]), ch("d", ["Arcanist"]), ch("e", ["Solo"]), ch("f", [])];
    const s = suggestTeams(champs, traits, 4, 3);
    expect(s[0].name).toBe("Arcanist");
    expect(s[0].ids.length).toBe(4);
    expect(new Set(s[0].ids).size).toBe(4);
  });
});

import { parseAbility, starValue } from "./ability";
import { applyTraits, parseStats } from "./rules";

describe("ability text", () => {
  it("reads damage, shield and stun of a spell", () => {
    const fx = parseAbility("Gain (10% max HP + 275/325/375% AP) Shield for 4 seconds. Then slam the ground, dealing 120/180/300% AP magic damage to adjacent enemies and Stunning them for 1.5 seconds.", 2);
    expect(fx.shield?.amount).toMatchObject({ ap: 325, maxHp: 10 });
    expect(fx.hits[0]).toMatchObject({ type: "magic", adjacent: true });
    expect(fx.hits[0].amount.ap).toBe(180);
    expect(fx.stun).toBe(1.5);
  });
  it("caps the placeholder 3-star values", () => {
    expect(starValue("70/105/5000", 3)).toBe(157.5);
    expect(starValue("28/42/60", 3)).toBe(60);
  });
});

describe("trait bonuses", () => {
  const champ = (id: string, traits: string[]): BuilderChampion => ({ id, name: id, cost: 1, icon: "", traits, stats: null, ability: null });
  const traits: BuilderTrait[] = [
    { id: "arc", name: "Arcanist", icon: "", tiers: [2, 4, 6], kind: "", key: "Arcanist", levelsEn: { "2": "12% AP, 25% AP to Arcanists" } },
    { id: "odd", name: "Odd", icon: "", tiers: [1], kind: "", key: "Unknown", levelsEn: { "1": "whatever" } },
  ];
  it("gives members more than the rest of the team", () => {
    const r = applyTraits([{ champ: champ("a", ["Arcanist"]), star: 1, items: 0, row: 0 }, { champ: champ("b", ["Arcanist"]), star: 1, items: 0, row: 0 }, { champ: champ("c", []), star: 1, items: 0, row: 1 }], traits);
    expect(r.mods.map((m) => m.ap)).toEqual([25, 25, 12]);
    expect(r.applied[0].simulated).toBe(true);
  });
  it("flags unknown traits as not simulated", () => {
    const r = applyTraits([{ champ: champ("a", ["Odd"]), star: 1, items: 0, row: 0 }], traits);
    expect(r.applied[0].simulated).toBe(false);
  });
  it("reads plain stats", () => {
    expect(parseStats("150 Shield; 6% Damage Amp")).toMatchObject({ shield: 150, dmgAmp: 6 });
    expect(parseStats("22 ArmorMR")).toMatchObject({ armor: 22, mr: 22 });
  });
});

describe("spells in the fight", () => {
  it("a shield and a stun change the outcome", () => {
    const fx = parseAbility("Gain 300% AP Shield for 4 seconds. Slam the target, dealing 100% AP magic damage and Stunning them for 2 seconds.", 1);
    const caster = a({ hp: 600, ad: 30, mana: 10, startMana: 10, fx, ap: 0, range: 1 });
    const r = simulate([caster, b({ hp: 600, ad: 40 })]);
    const cast = r.events.find((e) => e.kind === "cast");
    expect(cast?.shield).toBe(300);
    expect(cast?.stun).toBe(2);
    expect(r.stats[0].shielded).toBe(300 * r.stats[0].casts);
  });
  it("durability and damage amp scale damage", () => {
    const plain = simulate([a({ hp: 5000, ad: 100 }), b({ hp: 5000, ad: 1 })]).stats[0].damage;
    const amped = simulate([a({ hp: 5000, ad: 100, dmgAmp: 50 }), b({ hp: 5000, ad: 1 })]).stats[0].damage;
    expect(amped).toBeGreaterThan(plain * 1.3);
  });
});

describe("projectile counts and emblems", () => {
  it("reads the count of a spell from another sentence or a base value", async () => {
    const { parseAbility } = await import("./ability");
    const ahri = parseAbility("Start combat with 6 fox-fires and gain 2 after casting. Launch all fox-fires at the target, each dealing 28/42/400% AP magic damage.", 1);
    expect(ahri.hits[0].count).toBe(6);
    const jinx = parseAbility("Rapidly fire (16 + 1 per 35% bonus AS) missiles at nearby enemies, each dealing (43/65/350% AD + 6/9/30% AP) physical damage.", 1);
    expect(jinx.hits[0].count).toBe(16);
  });
  it("counts an emblem as one more member of its trait", async () => {
    const at = activeTraits;
    const traits: BuilderTrait[] = [{ id: "T_A", name: "A", icon: "i", tiers: [2, 4], kind: "" }];
    const champs: BuilderChampion[] = [{ id: "c1", name: "C1", cost: 1, icon: "", traits: ["A"], stats: null, ability: null }];
    expect(at(champs, traits)[0].tier).toBe(0);
    expect(at(champs, traits, ["T_A"])[0]).toMatchObject({ count: 2, tier: 2 });
    expect(at([], traits, ["T_A", "T_A"])[0].count).toBe(2);
  });
});

describe("saved teams merge", () => {
  it("keeps the most recent copy of each team and the newest first", async () => {
    const { mergeTeams } = await import("./saved");
    const t = (id: string, name: string, at: string) => ({ id, name, units: [], at });
    const out = mergeTeams([t("a", "old", "2026-01-01"), t("b", "b", "2026-03-01")], [t("a", "new", "2026-02-01")]);
    expect(out.map((x) => `${x.id}:${x.name}`)).toEqual(["b:b", "a:new"]);
  });
});
