import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { signInWith } from "@/core/account/store";
import { wallet } from "@/core/predictions/store";
import { ageUpTarget } from "./facts";
import { costDistractors, dailyQuestions, generateQuestions, numericDistractors, practiceSeries, quizDay, seeded } from "./generate";
import { dailyRanking, myDaily, quizCoins, saveDaily } from "./store";
import type { QuizCosts, QuizFacts, QuizUnit } from "./types";

const cost = (food: number, wood = 0, gold = 0, time = 20): QuizCosts => ({ food, wood, gold, stone: 0, oliveoil: 0, time });
const ALL = ["ab", "ay", "by", "ch", "de", "en", "fr", "gol", "hl", "hr", "ja", "je", "jin", "kt", "ma", "mo", "od", "ot", "ru", "sco"];
const unit = (baseId: string, name: string, age: number, civs: string[], hp: number, dmg: number, c: QuizCosts, mods: QuizUnit["weapons"][0]["mods"] = []): QuizUnit => ({
  baseId, name, nameEn: name, age, civs, hp, armor: { melee: 0, ranged: 0 }, costs: c, icon: "",
  weapons: dmg ? [{ type: "melee", damage: dmg, range: 0, mods }] : [],
});
const FACTS: QuizFacts = {
  units: [
    unit("villager", "Villageois", 1, ALL.filter((c) => c !== "fr"), 50, 0, cost(50)),
    unit("villager", "Villageois", 1, ["fr"], 50, 0, cost(50, 0, 0, 19.5)),
    unit("spearman", "Lancier", 1, ALL, 80, 8, cost(60, 20, 0, 15), [{ classes: [["cavalry"]], value: 17 }]),
    unit("knight", "Chevalier", 3, ALL, 230, 24, cost(140, 0, 100, 35)),
    unit("royal-knight", "Chevalier royal", 2, ["fr"], 190, 20, cost(140, 0, 100, 35)),
    unit("archer", "Archer", 2, ALL, 70, 5, cost(30, 50, 0, 15)),
  ],
  items: [
    { kind: "building", baseId: "house", name: "Habitation", nameEn: "House", age: 1, civs: ALL, costs: cost(0, 50, 0, 15), hp: 750, landmark: false, icon: "" },
    { kind: "building", baseId: "barracks", name: "Caserne", nameEn: "Barracks", age: 1, civs: ALL, costs: cost(0, 150, 0, 30), hp: 1500, landmark: false, icon: "" },
    { kind: "tech", baseId: "feudal-wing", name: "Croissance", nameEn: "Growth", age: 1, civs: ["ay"], costs: cost(400, 0, 200, 120), ageUp: 2, landmark: false, icon: "" },
  ],
};

describe("quiz questions", () => {
  const qs = generateQuestions(FACTS, "fr");
  const byId = (id: string) => qs.find((q) => q.id === id)!;

  it("asks with 4 different answers and the right one among them", () => {
    expect(qs.length).toBeGreaterThan(15);
    for (const q of qs) {
      expect(new Set(q.answers).size).toBe(4);
      expect(q.correct).toBeGreaterThanOrEqual(0);
    }
    const v = byId("cost:villager:all");
    expect(v.answers[v.correct]).toBe("50 nourriture");
    expect(v.level).toBe(1);
  });

  it("names the civ only when its value differs from the standard one, and never offers the other civ's value", () => {
    const std = byId("train:villager:all");
    expect(std.question).toBe("Villageois : quel temps de formation ?");
    expect(std.answers[std.correct]).toBe("20 s");
    expect(std.answers).not.toContain("19,5 s");
    const fr = byId("train:villager:fr");
    expect(fr.question).toBe("Villageois (Français) : quel temps de formation ?");
    expect(fr.answers[fr.correct]).toBe("19,5 s");
    expect(fr.answers).not.toContain("20 s");
  });

  it("covers counters, unique units and age-ups", () => {
    const b = byId("bonus:spearman:1:cavalry");
    expect(b.answers[b.correct]).toBe("+17");
    expect(b.level).toBe(3);
    const civ = byId("civ:royal-knight");
    expect(civ.answers[civ.correct]).toBe("Français");
    const wing = byId("time:tech:feudal-wing:ay");
    expect(wing.question).toBe("Croissance (Ayyoubides, passage à l'âge féodal) : quel temps de recherche ?");
  });

  it("gives the same questions in English, with the same ids", () => {
    const en = generateQuestions(FACTS, "en");
    expect(en.map((q) => q.id)).toEqual(qs.map((q) => q.id));
    expect(en.find((q) => q.id === "cost:knight:all")!.answers).toContain("140 food + 100 gold");
  });

  it("picks the same daily quiz for everyone, 10 questions from easy to expert", () => {
    const big = generateQuestions(FACTS, "fr");
    const a = dailyQuestions(big, "2026-12-22").map((q) => q.id);
    expect(dailyQuestions(big, "2026-12-22").map((q) => q.id)).toEqual(a);
    expect(a.length).toBe(10);
    expect(quizDay(new Date("2026-12-22T23:30:00Z"))).toBe("2026-12-23");
  });

  it("brings back earlier mistakes first, and filters by level and civ", () => {
    const s = practiceSeries(qs, { level: 0, civ: "fr", mistakes: ["civ:royal-knight", "unknown"] }, seeded(1));
    expect(s.map((q) => q.id)).toContain("civ:royal-knight");
    expect(s.every((q) => q.civs.includes("fr"))).toBe(true);
    expect(practiceSeries(qs, { level: 1, civ: null }, seeded(2)).every((q) => q.level === 1)).toBe(true);
  });

  it("makes credible wrong answers", () => {
    const d = numericDistractors(100, [90, 110, 400, 5], seeded(1));
    expect(d).toContain(90);
    expect(d).toContain(110);
    expect(d).not.toContain(400);
    expect(numericDistractors(20, [19.5, 22], seeded(1), [19.5])).not.toContain(19.5);
    const c = costDistractors(cost(60, 20), [cost(50, 0), cost(40, 30)], seeded(1));
    expect(c).toHaveLength(3);
    expect(c.every((x) => x.food > 0 && x.wood > 0)).toBe(true);
    expect(ageUpTarget(["Age III - Military Landmark"])).toBe(3);
    expect(ageUpTarget(["Advance to Age II"])).toBe(2);
  });
});

describe("daily quiz scores", () => {
  it("keeps the first try, ranks by score then time, and pays the 1Coins once", async () => {
    const pg = new PGlite();
    const db: Db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
    await migrate(db);
    await migrate(db);
    const user = (n: string) => signInWith(db, { provider: "discord", subject: n, label: n, name: n }, null);
    const a = await user("a");
    const b = await user("b");
    const before = (await wallet(db, a)).balance;
    expect(await saveDaily(db, a, "2026-12-22", 10, 60000)).toEqual({ coins: 30 });
    expect(await saveDaily(db, a, "2026-12-22", 3, 1000)).toBeNull();
    await saveDaily(db, b, "2026-12-22", 10, 50000);
    expect((await wallet(db, a)).balance).toBe(before + 30);
    expect((await dailyRanking(db, "2026-12-22")).map((r) => r.name)).toEqual(["b", "a"]);
    expect((await myDaily(db, a, "2026-12-22"))?.rank).toBe(2);
    expect(quizCoins(7)).toBe(14);
  });
});
