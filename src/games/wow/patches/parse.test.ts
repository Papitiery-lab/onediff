import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { classify, parseDate, parsePost } from "./parse";
import { groupDay } from "./group";
import { parseNewsList } from "./client";

const fixture = readFileSync(new URL("./__fixtures__/forever-hotfixes.html", import.meta.url), "utf8");

describe("parsePost", () => {
  const days = parsePost(fixture);
  it("reads the dated day and its sections", () => {
    expect(days[0].date).toBe("2026-12-18");
    expect(days[0].sections.map((s) => s.name)).toContain("Classes");
  });
  it("puts a class under its own header and keeps the developers' notes apart", () => {
    const classes = days[0].sections.find((s) => s.name === "Classes");
    expect(classes?.lines[0].path).toEqual(["Warrior"]);
    const camping = days[0].sections.find((s) => s.name === "Camping");
    expect(camping?.lines[0].notes[0]).toContain("Blessing of Wisdom");
  });
  it("sorts a day by class and keeps bosses under their section", () => {
    const g = groupDay(days[0]);
    expect(g.classes[0].cls).toBe("Warrior");
    expect(g.classes[0].verdict).toBe("fix");
    expect(g.others.some((o) => o.name === "Dungeons and Raids")).toBe(true);
  });
});

describe("parseDate", () => {
  it("reads Blizzard's dates", () => {
    expect(parseDate("December 21, 2026")).toBe("2026-12-21");
    expect(parseDate("Hotfixes")).toBeNull();
  });
});

describe("classify", () => {
  it("fix", () => expect(classify("Fixed a bug where Iron Will was failing to grant reduction to fears and stuns.")).toBe("fix"));
  it("buff by numbers", () => expect(classify("Whirlwind damage increased from 100% to 120%.")).toBe("buff"));
  it("nerf by numbers", () => expect(classify("Frost Strike damage reduced from 120% to 100% of Attack Power.")).toBe("nerf"));
  it("a longer cooldown is a nerf", () => expect(classify("Shield Wall cooldown increased from 4 min to 5 min.")).toBe("nerf"));
  it("a shorter cooldown is a buff", () => expect(classify("Shield Wall cooldown reduced from 5 min to 4 min.")).toBe("buff"));
  it("a plain change", () => expect(classify("Added an option to various NPCs.")).toBe("change"));
});

describe("parseNewsList", () => {
  it("keeps the update notes and tells the games apart", () => {
    const html = `x"blogList":{"blogs":[{"title":"WoW: Forever Hotfixes - December 18, 2026","id":24315281,"slug":"wow-forever-hotfixes-december-18-2026","url":"/news/24315281/x","author":"Blizzard Entertainment","description":"Here you will find a list.","category":null,"tags":["update notes","hotfixes"]},{"title":"Hotfixes: December 21, 2026","id":24315749,"slug":"hotfixes-december-21-2026","url":"/news/1/x","author":"B","description":"d","category":"12.1.7","tags":["update notes","hotfixes"]},{"title":"A story","id":3,"slug":"a","url":"/news/3/a","author":"B","description":"d","category":null,"tags":[]}]`;
    const l = parseNewsList(html);
    expect(l.map((p) => [p.id, p.game])).toEqual([[24315281, "forever"], [24315749, "retail"]]);
  });
});

describe("french and numbers", () => {
  it("reads French dates", () => expect(parseDate("13 novembre 2026")).toBe("2026-11-13"));
  it("reads (was X)", () => {
    expect(classify("Visceral Strength now grants 10% Strength (was 12%).")).toBe("nerf");
    expect(classify("Pillar of Frost now increases Strength by 20% (was 10%).")).toBe("buff");
  });
  it("a bigger refund of a cost is a buff", () => expect(classify("Illumination: Percentage of base mana cost refunded by this talent increased to 70% (was 50%).")).toBe("buff"));
  it("puts the French wording on lines of the same shape", async () => {
    const { mergeFrench } = await import("./parse");
    const en = parsePost('<p><strong><span style="color: #daa520;">December 1, 2026</span></strong></p><p><strong>Classes</strong></p><ul><li><strong>Mage</strong><ul><li>Fireball damage increased by 5%.</li></ul></li></ul>');
    const fr = parsePost('<p><strong><span style="color: #daa520;">1&#160;décembre&#160;2026</span></strong></p><p><strong>Classes</strong></p><ul><li><strong>Mage</strong><ul><li>Dégâts de Boule de feu augmentés de 5 %.</li></ul></li></ul>');
    const merged = mergeFrench(en, fr);
    expect(merged[0].sections[0].lines[0].fr?.text).toContain("Boule de feu");
    expect(groupDay(merged[0]).classes[0].specs[0].changes[0].fr?.text).toContain("Boule de feu");
  });
});
