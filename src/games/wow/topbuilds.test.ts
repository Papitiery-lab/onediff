import { describe, expect, it } from "vitest";
import { buildStats, compareToTop, splitTrees, toTopBuild, treeUsage, type TopBuild, type TreeNode } from "./topbuilds";

const profile = (name: string, head: number, enchant: number | null, code: string | null, ilvl = 640) => ({
  name, realm: "Hyjal", region: "eu", class: "Mage", active_spec_name: "Fire",
  gear: { item_level_equipped: ilvl, items: { head: { item_id: head, name: `Head ${head}`, item_level: 639, enchant, gems: [111, 222] }, finger1: { item_id: 5, name: "Ring A", item_level: 630, enchant: 9 }, finger2: { item_id: 6, name: "Ring B", item_level: 630, enchant: 9 } } },
  talentLoadout: code ? { loadout_text: code, loadout: [{ entry: { spell: { name: "Pyroblast" } } }] } : undefined,
});
const players = (...ps: unknown[]) => ps.map((p) => toTopBuild(p)!).filter(Boolean) as TopBuild[];

describe("toTopBuild", () => {
  it("reads gear, enchants, gems and talents", () => {
    const b = toTopBuild(profile("Aa", 1, 7, "CODE1"))!;
    expect(b.items.head).toEqual({ id: 1, name: "Head 1", ilvl: 639, enchant: 7, gems: [111, 222], icon: null, gemInfo: [], enchantInfo: null });
    expect(b.code).toBe("CODE1");
    expect(b.talents).toEqual(["Pyroblast"]);
    expect(b.ilvl).toBe(640);
  });
  it("is tolerant: no name, no gear, odd shapes", () => {
    expect(toTopBuild(null)).toBeNull();
    expect(toTopBuild({ name: "x" })).toBeNull();
    expect(toTopBuild({ name: "x", gear: { items: { head: { item_id: 3 } } }, talentLoadout: "nope" })?.items.head.name).toBe("#3");
  });
});

describe("buildStats", () => {
  const ps = players(profile("a", 1, 7, "C1"), profile("b", 1, 7, "C1"), profile("c", 2, 8, "C2"), profile("d", 1, 7, null));
  const s = buildStats(ps);
  it("counts players once and ranks", () => {
    expect(s.players).toBe(4);
    expect(s.codes[0]).toMatchObject({ code: "C1", count: 2, share: 0.5 });
    expect(s.items[0].slot).toBe("head");
    expect(s.items[0].items[0]).toMatchObject({ id: 1, share: 0.75 });
    expect(s.gems[0].share).toBe(1);
    expect(s.talents[0]).toMatchObject({ name: "Pyroblast", count: 3 });
  });
  it("groups both rings as one slot, a player counting once", () => {
    const ring = s.items.find((x) => x.slot === "finger")!;
    expect(ring.items.find((i) => i.id === 5)!.count).toBe(4);
    expect(s.avgIlvl).toBe(640);
  });
  it("handles an empty list", () => {
    expect(buildStats([])).toMatchObject({ players: 0, avgIlvl: null, codes: [], items: [] });
  });
});

describe("compareToTop", () => {
  const s = buildStats(players(profile("a", 1, 7, "C1"), profile("b", 1, 7, "C1"), profile("c", 1, 7, "C1")));
  it("lists the slots where a player differs from the majority", () => {
    const gaps = compareToTop(toTopBuild(profile("me", 2, 8, "C9"))!, s);
    expect(gaps.map((g) => `${g.slot}:${g.kind}`).sort()).toEqual(["head:enchant", "head:item"]);
    expect(gaps.find((g) => g.kind === "item")).toMatchObject({ mine: "Head 2", best: "Head 1", share: 1 });
  });
  it("says nothing when the player already matches", () => {
    expect(compareToTop(toTopBuild(profile("me", 1, 7, "C1"))!, s)).toEqual([]);
  });
});

describe("real Raider.io shape (checked live 09/12)", () => {
  const raw = {
    name: "Fnrsham", race: "Dwarf", class: "Shaman", active_spec_name: "Enhancement",
    gear: { item_level_equipped: 339, items: { head: { item_id: 271483, item_level: 334, enchant: 8017, icon: "inv_helm_x", name: "Serpent Crown", gems: [240906], gems_detail: [{ id: 240906, name: "16 Crit & 7 Haste", icon: "gem_x" }], enchants_detail: [{ id: 244007, name: "Enchant Helm - Rune", icon: "ench_x" }] } } },
    talentLoadout: { loadout_text: "CcQ", loadout: [{ node: { entries: [{ spell: { name: "Raging Maelstrom" } }, { spell: { name: "Other" } }] }, entryIndex: 1, rank: 1 }] },
  };
  it("reads talents, race, icons, gem and enchant names", () => {
    const b = toTopBuild(raw)!;
    expect(b.talents).toEqual(["Other"]);
    expect(b.race).toBe("Dwarf");
    expect(b.items.head.icon).toBe("inv_helm_x");
    expect(b.items.head.gemInfo?.[0].name).toBe("16 Crit & 7 Haste");
    expect(b.items.head.enchantInfo?.name).toBe("Enchant Helm - Rune");
  });
});

describe("talent tree stats", () => {
  const mk = (entry: number) => toTopBuild({
    name: "P", gear: { items: { head: { item_id: 1, item_level: 600 } } },
    talentLoadout: { loadout: [{ node: { id: 7, posX: 600, posY: 1200, subTreeId: 0, entries: [{ spell: { name: "A", icon: "a" } }, { spell: { name: "B", icon: "b" } }] }, entryIndex: entry }, { node: { id: 8, posX: 1200, posY: 1200, subTreeId: 5, entries: [{ spell: { name: "H" } }] }, entryIndex: 0 }] },
  })!;
  it("counts how many took each choice", () => {
    const s = buildStats([mk(0), mk(1), mk(1)]);
    const n = s.tree.find((t) => t.id === 7)!;
    expect(n.share).toBe(1);
    expect(n.entries.map((e) => e.count)).toEqual([1, 2]);
    expect(s.tree.find((t) => t.id === 8)!.sub).toBe(5);
  });
});

describe("splitTrees", () => {
  const node = (id: number, x: number, y: number, sub = 0): TreeNode => ({ id, x, y, sub, entries: [], count: 1, share: 1 });
  it("cuts the class tree from the spec tree at the widest empty stretch", () => {
    const t = [node(1, 600, 0), node(2, 1200, 600), node(3, 2400, 0), node(4, 9000, 0), node(5, 9600, 600), node(6, 3000, 0, 7)];
    const r = splitTrees(t);
    expect(r.classNodes.map((n) => n.id)).toEqual([1, 2, 3]);
    expect(r.specNodes.map((n) => n.id)).toEqual([4, 5]);
    expect(r.heroes).toEqual([7]);
  });
  it("keeps one tree when there is no wide gap", () => {
    const r = splitTrees([node(1, 0, 0), node(2, 600, 0), node(3, 1800, 0)]);
    expect(r.classNodes).toHaveLength(3);
    expect(r.specNodes).toHaveLength(0);
  });
});

describe("treeUsage", () => {
  const pick = (id: number, share: number, name: string): TreeNode => ({ id, x: 0, y: 0, sub: 0, entries: [{ name, icon: null, share, count: 1 } as TreeNode["entries"][number]], count: 1, share });
  it("rings the game nodes by how many of the best took them, by id then by name", () => {
    const game = [{ id: 1, names: ["A"] }, { id: 2, names: ["B"] }, { id: 3, names: ["Chaos"] }, { id: 4, names: ["Z"] }];
    const r = treeUsage(game, [pick(1, 1, "A"), pick(2, 0.4, "B"), pick(99, 0.1, "chaos")]);
    expect(r.tones).toEqual({ 1: "on", 2: "mid", 3: "off", 4: "off" });
    expect(r.usage[3].share).toBe(0.1);
    expect(r.usage[4]).toBeUndefined();
  });
});

describe("talent shares", () => {
  it("counts a player once on a talent listed once per point", () => {
    const pick = { id: 9, x: 0, y: 0, sub: 0, entry: 0, entries: [{ name: "Apex", icon: null }] };
    const player: TopBuild = { ...players(profile("a", 1, 7, null))[0], nodes: [pick, pick, pick] };
    const [node] = buildStats([player, { ...player, nodes: [] }]).tree;
    expect(node).toMatchObject({ count: 1, share: 0.5 });
    expect(node.entries[0].share).toBe(0.5);
  });
});
