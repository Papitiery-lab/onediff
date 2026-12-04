import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extract, toPlain } from "./wikitext";

const horseman = readFileSync(new URL("./__fixtures__/horseman.wikitext", import.meta.url), "utf8");

describe("toPlain", () => {
  it("keeps link labels, current values and resource costs", () => {
    expect(toPlain("[[Stable (Age of Empires IV)|Stables]] and [[Villager]]")).toBe("Stables and Villager");
    expect(toPlain("{{tt|115|110 before patch 15.3}} HP")).toBe("115 HP");
    expect(toPlain("costs {{Resources|food = 15|gold = 35}}")).toBe("costs 15 nourriture, 35 or");
    expect(toPlain("'''Horseman''' <small>(Early)</small><br />x")).toBe("Horseman (Early) x");
  });

  it("drops files, references, scripts and unknown templates", () => {
    expect(toPlain("a [[File:x.png|22px]] b<ref>source</ref> {{Quote|x|y}}<script>z</script>")).toBe("a b z");
  });
});

describe("extract", () => {
  it("reads the intro, tactics and changelog of a real unit page", () => {
    const p = extract("Horseman", horseman, "2026-11-30T10:00:00Z");
    expect(p.intro[0]).toMatch(/^The Horseman is a light melee cavalry unit in Age of Empires IV/);
    expect(p.intro.join(" ")).not.toMatch(/\[\[|\{\{|'''/);
    expect(p.tactics.length).toBeGreaterThan(0);
    expect(p.changelog.length).toBe(7);
    expect(p.changelog[1]).toMatch(/125\/155\/190\/225 hit points/);
    expect(p.url).toBe("https://ageofempires.fandom.com/wiki/Horseman");
  });
});
