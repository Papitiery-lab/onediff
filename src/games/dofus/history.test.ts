import { describe, expect, it } from "vitest";
import itemsJson from "./data/items.json";
import { freshDraft, goal, openedAs, PLACES, toMage, typed } from "./forge";
import { MAX_SEARCHES, readSearches, reopened, searchOf, storeSearches, withSearches } from "./history";
import { newBuild, SLOT_IDS, slotKind, type Build, type Item } from "./model";

const items = itemsJson as unknown as Item[];
const whole = (): Build => ({ ...newBuild("w"), cls: "iop", slots: Object.fromEntries(SLOT_IDS.filter((s) => s !== "mount").map((s, n) => [s, items.filter((i) => (slotKind(s) === "relic" ? i.k === "dofus" || i.k === "trophy" : i.k === slotKind(s)))[n].i])) });

describe("opening a build", () => {
  it("a complete one leaves the search free, one being made keeps its pieces", () => {
    const b = whole();
    expect(Object.keys(b.slots)).toHaveLength(PLACES);
    expect(openedAs(freshDraft("a"), b).kept).toEqual([]);
    const part = { ...b, slots: { hat: b.slots.hat, belt: b.slots.belt } };
    expect(openedAs(freshDraft("a"), part).kept).toEqual(["belt", "hat"]);
  });
  it("a search of magecraft alone starts again, but for what was typed", () => {
    const b: Build = { ...whole(), exo: { hat: "ap", belt: "mp" }, rune: { cloak: "t9" }, draco: { hat: "ebony" }, hand: { belt: [[9, 200]] } };
    expect(toMage(b)).toMatchObject({ exo: { belt: "mp" }, rune: {}, draco: {}, hand: { belt: [[9, 200]] } });
  });
  it("types a line, changes it, and takes it back", () => {
    let hand = typed(undefined, "hat", 9, 210);
    hand = typed(hand, "hat", 9, 220);
    hand = typed(hand, "hat", 45, 60);
    expect(hand).toEqual({ hat: [[9, 220], [45, 60]] });
    expect(typed(typed(hand, "hat", 9, null), "hat", 45, null)).toBeUndefined();
  });
});

describe("the history of searches", () => {
  const s = (n: number) => searchOf({ ...newBuild("x"), slots: { hat: n + 1 } }, [goal("ap", 11)], { n: 1, of: 1 }, `2026-12-29T10:00:${n}`);
  it("keeps the latest first, each build once, and not without end", () => {
    const l = withSearches(withSearches([], [s(1)]), [s(2)]);
    expect(l.map((x) => x.code)).toEqual([s(2).code, s(1).code]);
    expect(withSearches(l, [s(1)]).map((x) => x.code)).toEqual([s(1).code, s(2).code]);
    expect(withSearches(Array.from({ length: MAX_SEARCHES }, (_, n) => s(n)), [s(9999)])).toHaveLength(MAX_SEARCHES);
  });
  it("comes back with its goals and all its magecraft, under a new id", () => {
    const b: Build = { ...whole(), exo: { hat: "ap" }, hand: { belt: [[9, 200]] } };
    const d = reopened(freshDraft("a"), searchOf(b, [goal("ap", 11)], { n: 0, of: 1 }, "x"), "new", () => undefined)!;
    expect(d.build).toMatchObject({ id: "new", cls: "iop", slots: b.slots, exo: b.exo, hand: b.hand });
    expect([d.kept, d.objectives]).toEqual([[], [goal("ap", 11)]]);
  });
  it("survives a broken store and a full browser", () => {
    expect(readSearches("{")).toEqual([]);
    expect(readSearches('[{"code":1},null]')).toEqual([]);
    expect(storeSearches([s(1), s(2), s(3)], (x) => { if (x.length > 700) throw new Error("full"); }).length).toBeLessThan(3);
  });
});
