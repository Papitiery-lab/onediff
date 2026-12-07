import { describe as suite, expect, it } from "vitest";
import { describe, enrichItems, type CdItem } from "./items";

const cd: Record<string, CdItem> = {
  TFT_Item_Rod: { name: "Baguette", desc: "%i:scaleAP% +@AP@ puissance", composition: [], effects: { AP: 10 }, icon: null },
  TFT_Item_Cap: { name: "Coiffe", desc: "+@AP@ PA et @BonusDamage*100@% de dégâts<br>@TFTUnitProperty.:X@", composition: ["TFT_Item_Rod", "TFT_Item_Rod"], effects: { AP: 55, BonusDamage: 0.15 }, icon: null },
};
const items = [
  { id: "DA_Rod", name: "Baguette", icon: "r.png" },
  { id: "DA_Cap", name: "Coiffe", icon: "c.png" },
  { id: "DA_Cap_Radiant", name: "Coiffe lumineuse", icon: "l.png" },
  { id: "DA_Emb", name: "Emblème de Rock", icon: "e.png" },
];

suite("TFT items", () => {
  it("fills the numbers of a description", () => {
    expect(describe(cd.TFT_Item_Cap.desc, cd.TFT_Item_Cap.effects, "fr")).toBe("+55 PA et 15% de dégâts");
    expect(describe(cd.TFT_Item_Rod.desc, cd.TFT_Item_Rod.effects, "en")).toBe("AP +10 puissance");
    expect(describe("@Nope@", {}, "fr")).toBe("?");
  });

  it("sorts items into components, complete items, radiants and emblems, with their recipes", () => {
    const out = enrichItems(items, cd, "fr");
    const by = (id: string) => out.find((i) => i.id === id)!;
    expect(by("DA_Rod").kind).toBe("component");
    expect(by("DA_Cap").kind).toBe("complete");
    expect(by("DA_Cap_Radiant").kind).toBe("radiant");
    expect(by("DA_Emb").kind).toBe("emblem");
    expect(by("DA_Cap").recipe.map((r) => r.name)).toEqual(["Baguette", "Baguette"]);
    expect(by("DA_Cap").stats).toEqual(["AP"]);
    expect(by("DA_Rod").buildsInto.map((b) => b.id)).toEqual(["DA_Cap"]);
  });
});
