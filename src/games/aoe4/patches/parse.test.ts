import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { civId, classify, parsePatch, parsePatchNav } from "./parse";

const wikitext = readFileSync(new URL("./__fixtures__/patch-17.1.wikitext", import.meta.url), "utf8");

describe("classify", () => {
  it("reads the direction of a value, cost and time going down being buffs", () => {
    expect(classify("Grenadier damage increased from 12 → 13.").effect).toBe("buff");
    expect(classify("Atakebune health increased from 650 → 700.").effect).toBe("buff");
    expect(classify("Mounted Villager cost increased from 65 Food 50 Gold → 70 Food 50 Gold.").effect).toBe("nerf");
    expect(classify("Karma death penalty reduced from 4 → 3 points.").effect).toBe("buff");
    expect(classify("Pilgrim Ship movement speed reduced from 1 → 0.75.").effect).toBe("nerf");
    expect(classify("Imperial Official discount reduced from -30% → 15%.").effect).toBe("nerf");
  });
  it("keeps before and after, and spots fixes", () => {
    expect(classify("Grenadier damage increased from 12 → 13.")).toMatchObject({ before: "12", after: "13" });
    expect(classify("Deer decay rate while being carried reduced from 1.5 → 1.2 Food per second.")).toMatchObject({ before: "1.5", after: "1.2 Food per second", effect: "buff" });
    expect(classify("Fixed a bug which prevented Jin Stormlances from damaging individual targets.").effect).toBe("fix");
    expect(classify("Starting Karma increased from 100 to 300 points.").effect).toBe("buff");
  });
});

describe("parsePatch", () => {
  const notes = parsePatch("Patch 17.1.12388", wikitext);
  it("reads the infobox", () => {
    expect(notes.date).toBe("2026-12-01");
    expect(notes.officialUrl).toMatch(/ageofempires\.com/);
  });
  it("sorts the changes for every civilization and by civilization", () => {
    expect(notes.general.some((l) => /Deer decay rate/.test(l.text))).toBe(true);
    const chinese = notes.civs.find((c) => c.civs.includes("Chinese"));
    expect(chinese?.lines.some((l) => /Grenadier damage/.test(l.text) && l.effect === "buff")).toBe(true);
    expect(notes.civs.find((c) => c.civs.includes("Jeanne d'Arc"))?.civs).toEqual(["French", "Jeanne d'Arc"]);
    expect(notes.civs.find((c) => c.civs.includes("Japanese"))?.verdict).toBe("buff");
  });
});

describe("parsePatchNav", () => {
  it("lists the AoE IV patches newest first", () => {
    const nav = "{{1icons}} [[Patch 1.0a]] |}\n{{4icons}}\n|[[Update 17.0]]{{·}}[[Patch 17.1.12388]]\n|}";
    expect(parsePatchNav(nav)).toEqual(["Patch 17.1.12388", "Update 17.0"]);
  });
});

it("turns a civilization name into its aoe4world id", () => {
  expect(civId("Zhu Xi's Legacy")).toBe("zhu_xis_legacy");
  expect(civId("Holy Roman Empire")).toBe("holy_roman_empire");
});
