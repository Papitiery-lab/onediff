import { describe, expect, it } from "vitest";
import { agesInText, civsInText, tagTip, themesOf, titleSubject, unitsInText, type TipSource } from "./tags";

const tip = (fr: string, civs: string[] = [], vs: string[] = [], topics: string[] = []): TipSource => ({ id: "x", video: "v", link: "l", fr, civs, vs, topics });

describe("civilizations of a tip", () => {
  it("splits the side played and the side faced", () => {
    expect(civsInText("Jin contre la masse d'archers montés Rus.")).toEqual({ civs: ["jin_dynasty"], vs: ["rus"] });
    expect(civsInText("Avec les Rus, quand les Mongols raident tôt…", ["rus"])).toEqual({ civs: ["rus"], vs: ["mongols"] });
  });
  it("keeps the longest name and leaves a known variant's parent out", () => {
    expect(civsInText("La Dynastie Jin aime les pagodes.").civs).toEqual(["jin_dynasty"]);
    expect(civsInText("Zhu Xi reprend le concept chinois.", ["zhu_xis_legacy"])).toEqual({ civs: ["zhu_xis_legacy"], vs: [] });
  });
  it("reads the subject of a matchup title the extraction put in vs", () => {
    expect(titleSubject("Ottomans contre double centre-ville. Les Ottomans…")).toBe("ottomans");
    const t = tagTip(tip("Ottomans contre chevaliers : une seule ressource exposée.", [], ["french", "ottomans"]));
    expect(t.civs).toEqual(["ottomans"]);
    expect(t.vs).toEqual(["french"]);
  });
  it("keeps a lone opponent as the opponent unless the title plays it", () => {
    expect(tagTip(tip("Écossais en rush château : construire un second TC.", [], ["scots"]))).toMatchObject({ civs: [], vs: ["scots"] });
    expect(tagTip(tip("Templiers contre Chine : tour sur les cerfs.", [], ["knights_templar"]))).toMatchObject({ civs: ["knights_templar"], vs: ["chinese"] });
  });
  it("on an untagged tip, reads only the title, and drops lists", () => {
    expect(tagTip(tip("Moulin posé sur les baies : erreur. Autre erreur : un village chinois mal placé.")).civs).toEqual([]);
    expect(tagTip(tip("Lancaster : or passif des manoirs. Une amélioration…"))).toMatchObject({ civs: ["house_of_lancaster"], vs: [] });
    expect(tagTip(tip("Contrer Lancaster : ne pas laisser masser les Earl's Guard."))).toMatchObject({ civs: [], vs: ["house_of_lancaster"] });
    expect(tagTip(tip("Civilisations conseillées : Vikings, Anglais, Français et Abbassides.")).civs).toEqual([]);
  });
});

describe("ages, units and themes", () => {
  it("finds the ages", () => {
    expect(agesInText("Monter en Féodal puis à l'âge des châteaux")).toEqual([2, 3]);
    expect(agesInText("Garder ses villageois")).toEqual([]);
  });
  it("finds unit families the way videos name them, not verbs", () => {
    expect(unitsInText("Des piquiers contre ses archers montés, puis des MAA")).toEqual(["spearman", "maa", "horse_archer"]);
    expect(unitsInText("la lancer en avance pour ne pas bloquer")).toEqual([]);
  });
  it("uses the extraction's topics, else the words of the text", () => {
    expect(themesOf(["raid", "economy"], "")).toEqual(["pressure", "economy"]);
    expect(themesOf([], "Mure ton or avec des palissades")).toContain("defense");
  });
});

describe("tip view", () => {
  it("drops the civilization its own page already names", async () => {
    const { tipView } = await import("./index");
    const base = { id: "x", video: "v", link: "l", en: "", civs: [], vs: [], ages: [], units: [], themes: [], level: "mid" as const };
    expect(tipView({ ...base, fr: "Jeanne d'Arc : ouverture cerfs. Corps." }, "fr", "jeanne_darc").title).toBe("Ouverture cerfs");
    expect(tipView({ ...base, fr: "Jeanne d'Arc contre Anglais : tenir. Corps." }, "fr", "jeanne_darc").title).toBe("Contre Anglais : tenir");
    expect(tipView({ ...base, fr: "Ouverture cerfs. Corps." }, "fr", "jeanne_darc")).toMatchObject({ title: "Ouverture cerfs", body: "Corps." });
  });
});

describe("duplicate tips", () => {
  it("drops each duplicate and keeps the tip it points to", async () => {
    const { allTips } = await import("./index");
    const DUPLICATES = (await import("./duplicates.json")).default as Record<string, string>;
    const ids = new Set(allTips().map((t) => t.id));
    for (const [dup, kept] of Object.entries(DUPLICATES)) {
      expect(ids.has(dup), dup).toBe(false);
      expect(ids.has(kept), kept).toBe(true);
    }
    // "Attirer le sanglier vers sa base" was said in three videos: one tip is left.
    expect(allTips().filter((t) => /^Attirer le sanglier (vers sa base|près du forum)/.test(t.fr))).toHaveLength(1);
  });
});
