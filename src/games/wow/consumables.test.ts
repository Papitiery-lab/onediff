import { describe, expect, it } from "vitest";
import { aggregateConsumables, consumableKind, toPlayerAuras } from "./consumables";

const report = {
  masterData: { actors: [{ id: 1, name: "Aa" }, { id: 2, name: "Bb" }] },
  events: { data: [
    { type: "combatantinfo", sourceID: 1, auras: [{ ability: 10, name: "Flask of Tempered Aggression", icon: "inv_flask.jpg" }, { ability: 11, name: "Well Fed", icon: "x.jpg" }, { ability: 12, name: "Bloodlust" }] },
    { type: "combatantinfo", sourceID: 2, auras: [{ ability: 10, name: "Flask of Tempered Aggression" }, { ability: 13, name: "Hyper-Augmentation Rune" }] },
    { type: "combatantinfo", sourceID: 9, auras: [] },
  ] },
};

describe("consumables", () => {
  it("classifies auras by name", () => {
    expect(consumableKind("Flask of Alchemical Chaos")).toBe("flask");
    expect(consumableKind("Well Fed")).toBe("food");
    expect(consumableKind("Crystallized Augment Rune")).toBe("rune");
    expect(consumableKind("Algari Mana Oil")).toBe("oil");
    expect(consumableKind("Bloodlust")).toBeNull();
  });
  it("joins combatant info to players and skips unknown actors", () => {
    const p = toPlayerAuras(report);
    expect(p.map((x) => x.name)).toEqual(["Aa", "Bb"]);
    expect(p[0].auras[0]).toEqual({ id: 10, name: "Flask of Tempered Aggression", icon: "inv_flask" });
  });
  it("counts a player once per consumable and ranks by share", () => {
    const c = aggregateConsumables(toPlayerAuras(report));
    expect(c.players).toBe(2);
    const flask = c.kinds.find((k) => k.kind === "flask")!;
    expect(flask.items[0]).toMatchObject({ id: 10, count: 2, share: 1 });
    expect(c.kinds.map((k) => k.kind)).toEqual(["flask", "food", "rune"]);
  });
  it("is tolerant to garbage", () => {
    expect(toPlayerAuras(null)).toEqual([]);
    expect(aggregateConsumables([])).toEqual({ players: 0, kinds: [] });
  });
});
