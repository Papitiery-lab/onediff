import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
import { equalCost, hitOf, simulate, timeToKill } from "./combat";
import { closestUnit, mergeVariations, unitsFor, type ToolUnit } from "./units";
import { plan } from "./production";

const base = (o: Partial<ToolUnit>): ToolUnit => ({
  id: "x-2", baseId: "x", name: "X", age: 2, civs: ["fr"], classes: ["land_military", "infantry", "melee"],
  hitpoints: 100, armor: { melee: 0, ranged: 0 }, weapons: [], speed: 1.25,
  costs: { food: 60, wood: 20, gold: 0, stone: 0, oliveoil: 0, total: 80, time: 15, popcap: 1 },
  producedBy: ["barracks"], icon: "", combat: true, ...o,
});

const spear = base({
  id: "spearman-2", baseId: "spearman", name: "Lancier", classes: ["land_military", "infantry", "infantry_light", "melee"],
  hitpoints: 80, weapons: [{ type: "melee", damage: 7, speed: 1.875, range: 0.3, modifiers: [{ classes: [["cavalry"]], value: 17 }] }],
});
const horseman = base({
  id: "horseman-2", baseId: "horseman", name: "Cavalier", classes: ["land_military", "cavalry", "cavalry_light", "melee"],
  hitpoints: 125, armor: { melee: 0, ranged: 2 }, speed: 1.875,
  costs: { food: 100, wood: 20, gold: 0, stone: 0, oliveoil: 0, total: 120, time: 22, popcap: 1 },
  weapons: [{ type: "melee", damage: 9, speed: 1.75, range: 0.3, modifiers: [{ classes: [["ranged", "infantry"]], value: 9 }] }],
});
const archer = base({
  id: "archer-2", baseId: "archer", name: "Archer", classes: ["land_military", "infantry", "ranged", "infantry_light"],
  hitpoints: 70, speed: 1.125, costs: { food: 30, wood: 50, gold: 0, stone: 0, oliveoil: 0, total: 80, time: 15, popcap: 1 },
  weapons: [{ type: "ranged", damage: 5, speed: 1.625, range: 5, modifiers: [{ classes: [["infantry", "light"]], value: 3 }] }],
});

describe("hitOf", () => {
  it("adds bonus damage and removes armour, at least 1", () => {
    expect(hitOf(spear, horseman).damage).toBe(24);
    expect(hitOf(spear, horseman).bonus).toBe(17);
    expect(hitOf(archer, horseman).damage).toBe(3);
    expect(hitOf(archer, horseman, 0, 9).damage).toBe(1);
  });
  it("applies blacksmith levels on both sides", () => {
    expect(hitOf(spear, archer, 2, 1).damage).toBe(8);
  });
});

describe("simulate", () => {
  it("spearmen beat horsemen for the same resources", () => {
    const r = simulate({ unit: spear, count: equalCost(horseman, 10, spear), forge: 0 }, { unit: horseman, count: 10, forge: 0 });
    expect(r.winner).toBe("a");
    expect(r.lost.b).toBe(1200);
  });
  it("horsemen beat archers, and archers shoot first", () => {
    const r = simulate({ unit: archer, count: 15, forge: 0 }, { unit: horseman, count: 10, forge: 0 });
    expect(r.winner).toBe("b");
    expect(r.firstStrike).toBe("a");
    expect(r.approach).toBeGreaterThan(0);
  });
  it("numbers matter (square law)", () => {
    const r = simulate({ unit: spear, count: 20, forge: 0 }, { unit: spear, count: 10, forge: 0 });
    expect(r.winner).toBe("a");
    expect(r.survivors.a).toBeGreaterThanOrEqual(15);
    expect(r.timeline[0]).toEqual({ t: 0, a: 20, b: 10 });
  });
});

describe("units", () => {
  it("merges identical variations and picks the strongest one by age", () => {
    const merged = mergeVariations([spear, { ...spear, civs: ["en"] }, { ...spear, id: "spearman-3", age: 3, hitpoints: 95, civs: ["fr", "en"] }]);
    expect(merged).toHaveLength(2);
    expect(merged[0].civs).toEqual(["fr", "en"]);
    expect(unitsFor(merged, "en", 3).map((u) => u.id)).toEqual(["spearman-3"]);
    expect(unitsFor(merged, "en", 2).map((u) => u.id)).toEqual(["spearman-2"]);
  });
});

describe("plan", () => {
  it("adds up costs and villagers", () => {
    const villager = base({ id: "villager-1", baseId: "villager", combat: false, costs: { food: 50, wood: 0, gold: 0, stone: 0, oliveoil: 0, total: 50, time: 20, popcap: 1 } });
    const p = plan([{ unit: villager, buildings: 1 }, { unit: spear, buildings: 2 }]);
    // 3 villagers/min = 150 food; 8 spearmen/min = 480 food + 160 wood.
    expect(p.perMinute.food).toBe(630);
    expect(p.perMinute.wood).toBe(160);
    expect(p.villagers).toMatchObject({ food: 16, wood: 4, gold: 0 });
    expect(p.totalVillagers).toBe(20);
    expect(p.popPerMinute).toBe(11);
  });
});

describe("frames", () => {
  it("samples living units and hit points every quarter second", () => {
    const r = simulate({ unit: spear, count: 10, forge: 0 }, { unit: spear, count: 5, forge: 0 });
    expect(r.frames[0]).toEqual({ t: 0, a: 10, b: 5, hpA: 800, hpB: 400 });
    expect(r.frames[1].t).toBe(0.25);
    const last = r.frames[r.frames.length - 1];
    expect(last.b).toBe(0);
    expect(last.hpB).toBe(0);
    expect(last.hpA).toBeLessThan(800);
  });
});

describe("closestUnit", () => {
  const knight = base({ id: "royal-knight-2", baseId: "royal-knight", civs: ["fr"], classes: ["land_military", "cavalry", "cavalry_armored", "heavy", "knight", "melee"] });
  const lancer = base({ id: "lancer-3", baseId: "lancer", civs: ["ch"], classes: ["land_military", "cavalry", "cavalry_armored", "heavy", "knight", "melee"] });
  const chinese = [{ ...spear, civs: ["ch"] }, { ...archer, civs: ["ch"] }, { ...horseman, civs: ["ch"] }, lancer];
  it("keeps the same unit when the civ has it", () => {
    expect(closestUnit(chinese, spear)?.id).toBe("spearman-2");
  });
  it("gives the civ's equivalent of a unit it does not have", () => {
    expect(closestUnit(chinese, knight)?.baseId).toBe("lancer");
  });
});

describe("charge weapons", () => {
  it("leaves the one-hit charge lance out of the sustained damage", async () => {
    const { toToolUnit } = await import("./units");
    const pagoda = toToolUnit({
      id: "iron-pagoda-3", baseId: "iron-pagoda", name: "Iron Pagoda", age: 3, civs: ["jin"], classes: ["land_military", "cavalry_armored"],
      costs: { total: 240 }, hitpoints: 255, movement: { speed: 1.625 },
      armor: [{ type: "melee", value: 6 }, { type: "ranged", value: 4 }],
      weapons: [
        { id: "podao", attribName: "weapon_iron_pagoda_3_jin", type: "melee", damage: 21, speed: 1.5, range: { max: 0.29 } },
        { id: "lance", attribName: "weapon_iron_pagoda_3_charge_jin", type: "melee", damage: 31, speed: 0.525, range: { max: 1.04 } },
      ],
    })!;
    expect(pagoda.weapons).toHaveLength(1);
    expect(pagoda.weapons[0].damage).toBe(21);
  });
});

describe("weapons the simulators keep (audit 13/12)", () => {
  const base = { baseId: "x", name: "X", age: 3, civs: ["en"], classes: ["land_military", "infantry"], costs: { total: 100 }, hitpoints: 100, movement: { speed: 1 }, armor: [{ type: "ranged", value: 2 }] };
  it("counts every bolt of a burst, armour per bolt", async () => {
    const { toToolUnit } = await import("./units");
    const zhuge = toToolUnit({ ...base, id: "zhuge-nu-3", weapons: [{ id: "repeater-crossbow", type: "ranged", damage: 5, speed: 1.75, burst: { count: 3 }, range: { max: 5 } }] })!;
    const target = toToolUnit({ ...base, id: "t" })!;
    expect(hitOf(zhuge, target).damage).toBe(3 * (5 - 2));
  });
  it("leaves out braced and thrown extras and tech-upgrade weapons, keeps a unit's only weapon", async () => {
    const { toToolUnit } = await import("./units");
    const spear = toToolUnit({ ...base, id: "heavy-spearman-3", weapons: [
      { id: "spear", attribName: "weapon_heavy_spearman_3_tem", type: "melee", damage: 11, speed: 1.875, range: { max: 0.3 } },
      { id: "spearwall", attribName: "weapon_heavy_spearman_3_brace_tem", type: "melee", damage: 15, speed: 1.125, range: { max: 1 } },
    ] })!;
    expect(spear.weapons.map((w) => w.damage)).toEqual([11]);
    const donso = toToolUnit({ ...base, id: "donso-3", weapons: [
      { id: "spear", type: "melee", damage: 9, speed: 1.875, range: { max: 0.3 } },
      { id: "javelin", attribName: "weapon_javelin_1_donso", type: "ranged", damage: 8, speed: 0.75, range: { max: 6.5 } },
    ] })!;
    expect(donso.weapons.map((w) => w.type)).toEqual(["melee"]);
    const hird = toToolUnit({ ...base, id: "hirdman-3", weapons: [
      { id: "sword", type: "melee", damage: 15, speed: 1.375, range: { max: 0.3 } },
      { id: "ulfberht-sword", type: "melee", damage: 20, speed: 1.375, range: { max: 0.3 } },
    ] })!;
    expect(hird.weapons.map((w) => w.damage)).toEqual([15]);
    const serjeant = toToolUnit({ ...base, id: "serjeant-3", weapons: [{ id: "throwing-axe", attribName: "weapon_serjeant_2_tem", type: "melee", damage: 10, speed: 2, range: { max: 4 } }] })!;
    expect(serjeant.weapons).toHaveLength(1);
  });
});

describe("time to kill", () => {
  const unit = (over: Partial<ToolUnit>): ToolUnit =>
    ({ id: "x", baseId: "x", name: "x", age: 2, civs: [], classes: [], hitpoints: 100, armor: { melee: 0, ranged: 0 }, weapons: [], speed: 1, costs: {} as ToolUnit["costs"], producedBy: [], icon: "", combat: true, ...over }) as ToolUnit;
  it("counts the hits and the time between them", () => {
    const a = unit({ weapons: [{ type: "melee", damage: 10, speed: 1.5, range: 0, modifiers: [] } as never] });
    const b = unit({ hitpoints: 95, armor: { melee: 0, ranged: 0 } });
    // 10 hits of 10: the first at once, then 9 cycles of 1.5 s.
    expect(timeToKill(a, b)).toEqual({ hits: 10, seconds: 13.5 });
    expect(timeToKill(b, a)).toBeNull();
  });
});
