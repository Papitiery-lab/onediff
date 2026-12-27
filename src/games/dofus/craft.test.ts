import { describe, expect, it } from "vitest";
import { ingredientsOf, missingText, withDone, withHave, workOf, type Recipes } from "./craft";
import items from "./data/items.json";
import data from "./data/recipes.json";

// 1 and 2 are worn; 10 is crafted from 20 and 21; 20 is also asked for directly.
const r: Recipes = {
  jobs: { 5: ["Forgeron", "Smith"] },
  types: { 1: ["Bois", "Wood"] },
  things: { 10: ["Planche", "Plank", 1, 1, 1], 20: ["Bois", "Wood", 1, 1, 1], 21: ["Clou", "Nail", 1, 1, 1] },
  recipes: { 1: [5, 10, 2, 20, 3], 2: [5, 10, 1], 10: [5, 20, 4, 21, 1] },
};
const by = (w: ReturnType<typeof workOf>) => Object.fromEntries(w.needs.map((n) => [n.id, n.need]));

describe("craft workshop", () => {
  it("adds up the resources of the whole build, twice for an item worn twice", () => {
    expect(by(workOf({ slots: { hat: 1, belt: 2 } }, r))).toEqual({ 10: 3, 20: 3 });
    expect(by(workOf({ slots: { ring1: 2, ring2: 2 } }, r))).toEqual({ 10: 2 });
  });
  it("leaves out the items already owned, and names those without a recipe", () => {
    const w = workOf({ slots: { hat: 1, belt: 2, pet: 3 }, craft: withDone(undefined, 1) }, r);
    expect(by(w)).toEqual({ 10: 1 });
    expect(w.items.find((x) => x.id === 3)).toMatchObject({ job: null });
    expect(withDone(withDone(undefined, 1), 1).done).toEqual([]);
  });
  it("breaks an ingredient down only for what is missing", () => {
    const slots = { hat: 1, belt: 2 };
    expect(by(workOf({ slots, craft: { split: true } }, r))).toEqual({ 10: 3, 20: 15, 21: 3 });
    expect(by(workOf({ slots, craft: { split: true, have: { 10: 2 } } }, r))).toEqual({ 10: 3, 20: 7, 21: 1 });
    expect(by(workOf({ slots, craft: { split: true, have: { 10: 9 } } }, r))).toEqual({ 10: 3, 20: 3 });
  });
  it("counts what is ready and lists what is missing", () => {
    const w = workOf({ slots: { hat: 1 }, craft: withHave(withHave(undefined, 20, 3), 10, 1) }, r);
    expect(w.ready).toBe(1);
    expect(missingText(w.needs, (id) => r.things[id][0])).toBe("1 x Planche");
  });
  it("keeps quantities whole and positive", () => {
    expect(withHave({ have: { 1: 4 } }, 1, -2).have).toEqual({});
    expect(withHave(undefined, 1, Number.NaN).have).toEqual({});
    expect(withHave(undefined, 1, 2.7).have).toEqual({ 1: 2 });
  });
});

describe("recipes of the game", () => {
  const all = data as unknown as Recipes;
  it("names every ingredient, its type and the job", () => {
    for (const [id, row] of Object.entries(all.recipes)) {
      expect(all.jobs[row[0]]).toBeDefined();
      for (const [x, n] of ingredientsOf(all, Number(id))) {
        expect(n).toBeGreaterThan(0);
        expect(all.types[all.things[x][4]]).toBeDefined();
      }
    }
  });
  it("breaks every item down without going round in circles", () => {
    for (const it of items as { i: number }[]) {
      const w = workOf({ slots: { hat: it.i }, craft: { split: true } }, all);
      for (const n of w.needs) expect(Number.isSafeInteger(n.need)).toBe(true);
    }
  });
});
