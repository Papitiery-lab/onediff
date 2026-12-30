import { describe, expect, it } from "vitest";
import data from "./data/items.json";
import { exoOn, gearRows, statRows } from "./compare";
import { canExo, newBuild, type Build, type Item, type Slot } from "./model";

const ITEMS = data as unknown as Item[];
const BY = new Map(ITEMS.map((i) => [i.i, i]));
const of = (k: Slot, n = 0) => ITEMS.filter((i) => i.k === k)[n].i;
const build = (slots: Build["slots"], exo?: Build["exo"]): Build => ({ ...newBuild("x"), slots, exo });

describe("two builds side by side", () => {
  it("puts an item worn by both on the same line, whatever its ring or relic place", () => {
    const rows = gearRows(build({ ring1: of("ring"), ring2: of("ring", 1), d1: of("dofus") }), build({ ring1: of("ring", 1), ring2: of("ring", 2), d4: of("dofus") }), BY);
    const same = rows.filter((r) => r.same).map((r) => r.a!.item.i);
    expect(same).toEqual([of("ring", 1), of("dofus")]);
    expect(rows).toHaveLength(3);
    expect(rows.find((r) => !r.same)).toMatchObject({ a: { item: { i: of("ring") } }, b: { item: { i: of("ring", 2) } } });
  });
  it("faces a pet with a mount, and leaves out places empty on both sides", () => {
    const rows = gearRows(build({ pet: of("pet") }), build({ mount: of("mount") }), BY);
    expect(rows).toHaveLength(1);
    expect(rows[0].b!.item.k).toBe("mount");
  });
  it("counts the same item with another exo as a difference, and names the item that carries it", () => {
    const hat = ITEMS.find((i) => i.k === "hat" && canExo(i, "ap"))!;
    const a = build({ hat: hat.i }, { hat: "ap" });
    const b = build({ hat: hat.i });
    expect(gearRows(a, b, BY)[0].same).toBe(false);
    expect(exoOn(a, BY).ap?.i).toBe(hat.i);
    expect(exoOn(b, BY).ap).toBeNull();
  });
  it("keeps the stats that one of the two has, and always those of a fight against players", () => {
    const g = statRows({ ap: 12, crit: 0, vit: 10 }, { ap: 11, crit: 0, lock: 5 });
    expect(g.flatMap((x) => x.rows.map((r) => r.key))).toEqual(["ap", "vit", "flee", "lock", "apDodge", "mpDodge", "critRes", "pushRes"]);
  });
});
