import { describe, expect, it } from "vitest";
import { CATALOG as cat } from "../catalog";
import { OFFICIAL } from "../components/fight-builds";
import { sampleFor } from "../examples";
import { decodeBuild, encodeBuild, newBuild } from "../model";
import { deckOf, GOALS } from "./deck";
import { sheetOf } from "./sheet";
import { spellsOf } from "./spells";
import { choicesOf, inBar, swapped, withDeck } from "./variants";

const id = (c: string) => cat.classBySlug.get(c)!.i;
const wear = (c: string, el: "str" | "int" | "cha" | "agi") => sheetOf({ ...sampleFor(OFFICIAL, c, el)!, cls: c }, cat);
const ids = (d: ReturnType<typeof deckOf>) => d.picks.map((p) => p.spell.id);

describe("the twelve best spells", () => {
  it.each(["iop", "eniripsa"])("are twelve, one of each pair, whatever the %s wants", (c) => {
    const other = c === "iop" ? "eniripsa" : "iop";
    for (const el of ["str", "int", "cha", "agi"] as const) for (const goal of GOALS) {
      const deck = deckOf(id(c), wear(c, el), goal, { cls: id(other), sheet: wear(other, "cha") });
      expect(deck.picks).toHaveLength(12);
      expect(new Set(deck.picks.map((p) => p.spell.variantOf ?? p.spell.id)).size).toBe(12);
      const turn = deck.own ?? deck.help!;
      expect(turn.steps.length).toBeGreaterThan(0);
      for (const s of turn.steps) expect(ids(deck)).toContain(s.spell.id);
    }
  }, 60_000);
  it("hit as hard as all the spells of a Iop together", () => {
    for (const el of ["str", "cha"] as const) { const { own } = deckOf(id("iop"), wear("iop", el), "strike", null); expect(own!.damage).toBe(own!.all); }
  }, 30_000);
  it("fill the vial with the element of the friend, and add to its turn", () => {
    for (const [el, letter] of [["cha", "w"], ["str", "e"]] as const) {
      const deck = deckOf(id("eniripsa"), wear("eniripsa", "int"), "help", { cls: id("iop"), sheet: wear("iop", el) });
      expect(deck.picks.find((p) => p.gain.stat === "vial" && p.gain.value)!.spell.hits.some((h) => h.el === letter)).toBe(true);
      expect(deck.help!.vial).toMatchObject({ stat: el, value: 150 });
      expect(deck.help!.after).toBeGreaterThan(deck.help!.before);
    }
  }, 30_000);
});

describe("taking them", () => {
  const choices = choicesOf(spellsOf(id("iop")));
  const deck = choices.slice(0, 12).map((c, i) => c[i % 2 && c.length > 1 ? 1 : 0].id);
  it("puts them in the bar, first and in order, and leaves the other pairs", () => {
    const far = choices[15][1].id;
    const got = withDeck(choices, new Set([far]), deck);
    expect(got.spells).toContain(far);
    for (const s of deck) expect(choices.some((c) => c[0].id === s) || got.spells.includes(s)).toBe(true);
    const bar = spellsOf(id("iop")).filter((s) => deck.includes(s.id) || s.id === far).sort(inBar(got.deck)).map((s) => s.id);
    expect(bar).toEqual([...deck, far]);
  });
  it("follows a variant taken later, at the same place", () => {
    const to = choices[0].find((s) => s.id !== deck[0])!.id;
    expect(swapped(choices, deck, to)).toEqual([to, ...deck.slice(1)]);
  });
  it("goes with a shared build", () => {
    expect(decodeBuild(encodeBuild({ ...newBuild("x"), cls: "iop", deck }), "x")?.deck).toEqual(deck);
  });
});
