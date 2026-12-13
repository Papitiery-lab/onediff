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

describe("spell reading on known cases", () => {
  it("reads the heal of a spell that ends the sentence or scales with max HP", async () => {
    const { parseAbility: pa } = await import("./ability");
    expect(pa("Heal 450/575/725% AP. Toss bandages at the 4 nearest enemies, dealing 100/150/240% AP magic damage.", 2).heal?.ap).toBe(575);
    const g = pa("Heal (10% max HP + 350/400/2400% AP), then fire a wave towards the current target, dealing 70/105/2800% AD physical damage to enemies hit.", 2).heal;
    expect(g).toMatchObject({ maxHp: 10, ap: 400 });
  });
  it("counts streams and bolts named with an adjective", async () => {
    const { parseAbility: pa } = await import("./ability");
    expect(pa("Throw 3 confetti streams at the target that each deal 70/105/155% AP magic damage.", 2).hits[0].count).toBe(3);
  });
  it("does not add an alternative effect or a once-in-N-casts effect in full", async () => {
    const { parseAbility: pa } = await import("./ability");
    const ahri = pa("Launch all fox-fires at the target, each dealing 28/42/400% AP magic damage. If in the flow, instead launch a heart at the target that deals 235/350/2000% AP magic damage.", 2);
    expect(ahri.hits).toHaveLength(1);
    const yas = pa("Dash and thrust, dealing 180/270/1400% AD physical damage. Every 3rd cast, knock up the target and deal 400/600/2500% AD physical damage.", 2);
    expect(yas.hits[1].count).toBeCloseTo(1 / 3, 5);
  });
  it("sums a bouncing shot that loses damage on each hit", async () => {
    const { parseAbility: pa } = await import("./ability");
    const mf = pa("Fire a pinball towards the target, dealing (150/225/1337% AD + 15/25/908% AP) physical damage. After hitting an enemy, it continues bouncing until damaging enemies 12 times, reducing its damage by 30% each hit. (Minimum damage: 20%)", 2);
    expect(mf.hits[0].count).toBeGreaterThan(3);
    expect(mf.hits[0].count).toBeLessThan(4);
  });
  it("reads timers of champions that cast every few seconds", async () => {
    const { castPeriod } = await import("./ability");
    expect(castPeriod("Cannot attack, instead every 3 seconds, gain 30 Mana, deal 120% AP magic damage.", 220)).toBe(3);
    expect(castPeriod("Every second, zap adjacent enemies, dealing 12% AP magic damage.", 0)).toBe(1);
    expect(castPeriod("Every 3rd attack is replaced with a rock.", 3)).toBeNull();
    expect(castPeriod("Every 6 seconds, Captivate the farthest enemy.", 100)).toBeNull();
  });
});

describe("mana, timers and item stats in a fight", () => {
  const champ = (over: Record<string, unknown>) => ({ id: "c", name: "C", icon: "", ability: null, abilityEn: null, stats: { hp: 900, mana: 60, initialMana: 0, armor: 30, magicResist: 30, damage: 50, attackSpeed: 1, range: 1 }, ...over });
  it("a mana bar of 3 counts attacks: three attacks make a cast, not one", () => {
    const gnar = toSimUnit(champ({ abilityEn: "Every 3rd attack is replaced with a rock that deals 120/180/270% AD physical damage.", stats: { hp: 900, mana: 3, initialMana: 0, armor: 30, magicResist: 30, damage: 50, attackSpeed: 1, range: 1 } }), { side: "a", row: 4, col: 3 });
    expect(gnar.manaPerAttack).toBe(1);
    expect(gnar.startMana).toBe(0);
  });
  it("a champion that cannot attack still casts on its timer", () => {
    const sona = toSimUnit(champ({ abilityEn: "Cannot attack, instead every 3 seconds, gain 30 Mana, deal 120/180/1000% AP magic damage to the 3 nearest enemies.", stats: { hp: 900, mana: 220, initialMana: 0, armor: 30, magicResist: 30, damage: 50, attackSpeed: 1, range: 4 } }), { side: "a", row: 4, col: 3 });
    expect(sona.period).toBe(3);
    const r = simulate([sona, b({ hp: 5000 })]);
    expect(r.stats[0].casts).toBeGreaterThanOrEqual(3);
    expect(r.stats[0].damage).toBeGreaterThan(0);
  });
  it("items give crit, damage amp, percent health and omnivamp", () => {
    const u = toSimUnit(champ({}), { side: "a", row: 4, col: 3, bonus: { CritChance: 35, BonusDamage: 0.15, BonusPercentHP: 0.18, StatOmnivamp: 0.2, Health: 500 } });
    expect(u.crit).toBe(60);
    expect(u.dmgAmp).toBeCloseTo(15, 5);
    expect(u.hp).toBe(Math.round((900 + 500) * 1.18));
    expect(u.omnivamp).toBeCloseTo(20, 5);
  });
  it("a unit hit fills its mana, so tanks cast sooner than their attacks alone allow", () => {
    const caster = a({ mana: 100, startMana: 0, ad: 0, hp: 5000 });
    const hitter = b({ ad: 400, hp: 100000, as: 2 });
    const r = simulate([caster, hitter]);
    expect(r.stats[0].casts).toBeGreaterThan(0);
  });
});
