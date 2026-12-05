import { describe, expect, it } from "vitest";
import { itemKind, onRift, patchName, type RawItem } from "./ddragon";
import { toLines } from "./text";

const item = (over: Partial<RawItem>): RawItem => ({
  name: "x",
  description: "",
  image: { full: "x.png" },
  gold: { base: 0, total: 3000, sell: 0, purchasable: true },
  tags: [],
  maps: { "11": true },
  ...over,
});

describe("toLines", () => {
  it("garde le texte, coupe aux <br> et enlève les balises de Riot", () => {
    const raw =
      "<mainText><stats><attention>+105</attention> puissance<br><attention>+50</attention>&nbsp;armure</stats><br><br><active>Pause temporelle</active><br>Vous entrez en <keyword>stase</keyword>.</mainText>";
    expect(toLines(raw)).toEqual(["+105 puissance", "+50 armure", "Pause temporelle", "Vous entrez en stase."]);
  });
  it("enlève les balises du client avec attributs", () => {
    expect(toLines("des <lol-uikit-tooltipped-keyword key='X'>dégâts adaptatifs</lol-uikit-tooltipped-keyword>")).toEqual([
      "des dégâts adaptatifs",
    ]);
  });
});

describe("objets", () => {
  it("garde seulement les objets achetables sur la Faille de l'invocateur", () => {
    expect(onRift("3157", item({}))).toBe(true);
    expect(onRift("323003", item({}))).toBe(false); // copie Arena / ARAM
    expect(onRift("3157", item({ maps: { "11": false } }))).toBe(false);
    expect(onRift("3600", item({ requiredChampion: "Kalista" }))).toBe(false);
  });
  it("classe les objets", () => {
    expect(itemKind(item({ from: ["1058"] }))).toBe("legendaires");
    expect(itemKind(item({ tags: ["Boots"], gold: { base: 300, total: 300, sell: 0, purchasable: true } }))).toBe("bottes");
    expect(itemKind(item({ tags: ["Jungle"], gold: { base: 450, total: 450, sell: 0, purchasable: true } }))).toBe("depart");
    expect(itemKind(item({ tags: ["Consumable"] }))).toBe("consommables");
    expect(itemKind(item({ from: ["1036"], into: ["3071"], gold: { base: 400, total: 1100, sell: 0, purchasable: true } }))).toBe(
      "intermediaires",
    );
    expect(itemKind(item({ into: ["3071"], gold: { base: 350, total: 350, sell: 0, purchasable: true } }))).toBe("base");
  });
  it("donne le numéro de patch", () => {
    expect(patchName("16.23.1")).toBe("16.23");
  });
});
