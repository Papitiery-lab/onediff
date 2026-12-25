import { describe, expect, it } from "vitest";
import { toNodes } from "./blizzard";

const tip = (id: number, name: string) => ({ talent: { id, name }, spell_tooltip: { spell: { id: id * 10, name }, description: `${name}.` } });

describe("toNodes", () => {
  it("reads both talents of a choice node", () => {
    const [n] = toNodes([{ id: 1, display_row: 1, display_col: 1, node_type: { type: "CHOICE" }, ranks: [{ rank: 1, choice_of_tooltips: [tip(5, "A"), tip(6, "B")] }] }]);
    expect(n).toMatchObject({ choice: true, names: ["A", "B"], talentIds: [5, 6], max: 1 });
    expect(n.talents[1].spellId).toBe(60);
  });
  it("keeps one talent for a node with several ranks", () => {
    const [n] = toNodes([{ id: 1, display_row: 1, display_col: 1, ranks: [{ rank: 1, tooltip: tip(5, "A") }, { rank: 2, tooltip: tip(5, "A") }] }]);
    expect(n).toMatchObject({ choice: false, names: ["A"], max: 2 });
  });
  it("leaves out a node without any talent", () => {
    expect(toNodes([{ id: 1, display_row: 1, display_col: 9, node_type: { type: "CHOICE" }, ranks: [{ rank: 1 }] }])).toEqual([]);
  });
});
