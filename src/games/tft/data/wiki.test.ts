import { describe, expect, it } from "vitest";
import { buildSet, cleanWiki, parseLua } from "../../../../scripts/tft-wiki-lib.mjs";

describe("wiki des données TFT", () => {
  it("lit un tableau Lua avec commentaires et clés numériques", () => {
    const t = parseLua('-- <pre>\nreturn {\n  ["A"] = {\n    [19] = { ["tier"] = 2, ["origin"] = {"X"}, --[[ ignoré ]] ["hp"] = 500 -- fin\n    },\n  },\n}');
    expect(t).toEqual({ A: { 19: { tier: 2, origin: { 1: "X" }, hp: 500 } } });
  });
  it("transforme les modèles du wiki en texte simple", () => {
    expect(cleanWiki("Deals {{as|{{ap|28|42|400}}% {{tiptft|AP|{{as|AP}}}}}} {{as|magic damage}} to '''all''' [[File:x.png|20px|link=]]")).toBe("Deals 28/42/400% AP magic damage to all");
  });
  it("garde les champions et traits du set demandé seulement", () => {
    const units = parseLua('return {["A"]={[18]={["tier"]=1},[19]={["tier"]=3,["origin"]={"K"},["class"]={"C"},["abilityname"]="Z",["active"]="boom",["hp"]=700,["as"]=0.8}},["B"]={[18]={["tier"]=2}}}');
    const traits = parseLua('return {["K"]={[19]={["type"]="Origin",["synergy"]="s",["levels"]={[2]="a",[4]="b"}}},["L"]={[18]={["type"]="Class"}}}');
    const s = buildSet(units, traits, 19);
    expect(s.champions.map((c: { name: string }) => c.name)).toEqual(["A"]);
    expect(s.champions[0]).toMatchObject({ cost: 3, traits: ["K", "C"], stats: { hp: 700, attackSpeed: 0.8 } });
    expect(s.traits).toEqual([{ name: "K", kind: "Origin", desc: "s", tiers: [2, 4], levels: { 2: "a", 4: "b" } }]);
  });
});

describe("traductions des textes du wiki", () => {
  it("presque tous les sorts et traits ont leur traduction française", async () => {
    const { default: wiki } = await import("./set.wiki.json");
    const { default: fr } = await import("./set.wiki.fr.json");
    const { hashText } = await import("./hash");
    const table = fr as Record<string, string>;
    const missing = [
      ...wiki.champions.filter((c) => c.ability?.desc && !table[hashText(c.ability.desc)]).map((c) => c.name),
      ...wiki.traits.filter((t) => t.desc && !table[hashText(t.desc)]).map((t) => t.name),
    ];
    // A text the wiki changes shows in English until it is translated again, so the daily data update must not fail on a few of them.
    expect(missing.length).toBeLessThan((wiki.champions.length + wiki.traits.length) * 0.1);
  });
});
