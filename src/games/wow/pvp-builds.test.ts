import { describe, expect, it } from "vitest";
import { buildEntries, cleanEnchant, loc, toItems, toLoadout, toPvpBuild } from "./pvp-builds";
import { buildStats } from "./topbuilds";

describe("loc", () => {
  it("picks the language of a multi-locale text, English as a fallback", () => {
    const v = { en_GB: "Helm", fr_FR: "Casque", en_US: "Helm" };
    expect(loc(v, "fr")).toBe("Casque");
    expect(loc(v, "en")).toBe("Helm");
    expect(loc({ en_US: "Only" }, "fr")).toBe("Only");
    expect(loc("plain", "fr")).toBe("plain");
    expect(loc(null, "fr")).toBeNull();
  });
});

describe("cleanEnchant", () => {
  it("keeps the name of the enchant", () => {
    expect(cleanEnchant("Enchanted: Enchant Helm - Empowered Blessing of Speed |A:Professions-ChatIcon-Quality-12-Tier2:20:20|a")).toBe("Empowered Blessing of Speed");
    expect(cleanEnchant("Enchanté : Enchantement de casque – bénédiction de vitesse renforcée |A:x:20:20|a")).toBe("Bénédiction de vitesse renforcée");
  });
});

const L = (en: string, fr: string) => ({ en_US: en, en_GB: en, fr_FR: fr });
const equipment = {
  equipped_items: [
    { slot: { type: "HEAD" }, item: { id: 1 }, name: L("Helm", "Casque"), level: { value: 300 }, enchantments: [{ enchantment_id: 7, display_string: L("Enchanted: Enchant Helm - Speed", "Enchanté : Casque – vitesse") }], sockets: [{ item: { id: 9, name: L("Gem", "Gemme") } }], set: { item_set: { name: L("Echo", "Écho") } } },
    { slot: { type: "NECK" }, item: { id: 2 }, name: L("Amulet", "Amulette"), level: { value: 290 }, modified_crafting_stat: [{ id: 1 }], limit_category: "Unique-Equipped: Embellished (2)" },
    { slot: { type: "TABARD" }, item: { id: 3 }, name: "Tabard", level: { value: 1 } },
  ],
};
const specs = {
  active_specialization: { id: 10 },
  active_hero_talent_tree: { id: 37 },
  specializations: [
    {
      specialization: { id: 10, name: L("Fire", "Feu") },
      pvp_talent_slots: [{ selected: { talent: { id: 5, name: L("Ring", "Anneau") }, spell_tooltip: { spell: { id: 55 } } } }],
      loadouts: [{ is_active: true, talent_loadout_code: "CODE", selected_class_talents: [{ id: 100, tooltip: { talent: { id: 1000, name: L("Blink", "Transfert") }, spell_tooltip: { spell: { id: 1001 } } } }], selected_spec_talents: [], selected_hero_talents: [{ id: 200, tooltip: { talent: { id: 2000, name: L("Hero", "Héros") } } }] }],
    },
  ],
};

describe("toItems", () => {
  it("reads items, enchants, gems, set, craft and embellishment, and skips the tabard", () => {
    const it = toItems(equipment, "fr");
    expect(Object.keys(it)).toEqual(["head", "neck"]);
    expect(it.head).toMatchObject({ id: 1, name: "Casque", ilvl: 300, enchant: 7, gems: [9], set: "Écho", craft: false, embellished: false });
    expect(it.head.enchantInfo?.name).toBe("Vitesse");
    expect(it.neck).toMatchObject({ craft: true, embellished: true, set: null });
  });
});

describe("toLoadout and toPvpBuild", () => {
  it("reads the active loadout and joins the nodes to their position", () => {
    const l = toLoadout(specs)!;
    expect(l).toMatchObject({ specId: 10, heroTree: 37, code: "CODE" });
    expect(l.pvp[0].name.fr).toBe("Anneau");
    const layout = new Map([[100, { x: 600, y: 600, sub: 0 }], [200, { x: 1200, y: 600, sub: 37 }]]);
    const entries = buildEntries([l]);
    const b = toPvpBuild({ name: "A", realm: "r", cls: "Mage", spec: "Fire", race: "Human", equipment, loadout: l, entries }, "fr", layout, new Map([[1001, "123"], [55, "9"]]))!;
    expect(b.nodes).toHaveLength(2);
    expect(b.nodes![0]).toMatchObject({ id: 100, entry: 0, sub: 0 });
    expect(b.nodes![0].entries[0]).toMatchObject({ name: "Transfert", icon: "123", spellId: 1001 });
    expect(b.nodes![0].kind).toBe("class");
    expect(b.nodes![1].kind).toBe("hero");
    expect(b.nodes![1].sub).toBe(37);
    expect(b.pvp).toEqual([{ id: 5, name: "Anneau", icon: "9" }]);
    const st = buildStats([b, b]);
    expect(st.pvp![0]).toMatchObject({ name: "Anneau", share: 1 });
    expect(st.items[0].items[0]).toMatchObject({ set: "Écho" });
  });
  it("returns null without equipment and no loadout for an empty profile", () => {
    expect(toLoadout({})).toBeNull();
    expect(toItems({}, "en")).toEqual({});
  });
});
