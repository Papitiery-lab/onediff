import { describe, expect, it } from "vitest";
import { tells } from "./catalog-lite";
import { CATALOG } from "./catalog";
import passives from "./data/passives.json";
import { BOUND_TO, parseItemList } from "./model";
import { wornOf } from "./poutch/duel-worn";

const dofus = CATALOG.items.filter((i) => i.k === "dofus");
describe("what the site says of each Dofus", () => {
  it("gives stats or an effect for every one of them", () => {
    expect(dofus.length).toBeGreaterThan(30);
    expect(dofus.filter((d) => !d.f.some(tells) && !(d.i in passives)).map((d) => d.n)).toEqual([]);
  });
  it("gives the stats the cards of the game show", () => {
    const of = (id: number) => CATALOG.itemById.get(id)!.f.filter(tells).map((e) => e[2]);
    expect([7754, 7115, 20286, 694, 18043, 739].map(of)).toEqual([[1], [4, 4, 4, 4, 4], [300], [80], [], [10]]);
  });
  it("tells the same Sylvestre as the game", () => {
    const d = CATALOG.itemById.get(29136)!;
    expect(d.f.filter(tells)).toHaveLength(1);
    expect((passives as unknown as Record<string, [string, string, string[]]>)["29136"][2][0]).toBe("Le porteur gagne 8 de Puissance pendant 2 tours pour chaque PM qu'il utilise.");
  });
  it("reads a bound version as the real one, in a build, a list or a fight", () => {
    for (const [bound, real] of Object.entries(BOUND_TO)) expect(CATALOG.itemById.get(Number(bound))?.i).toBe(real);
    expect(wornOf({ d1: 29134 })).toEqual([29136]);
    expect(parseItemList("Dofus Sylvestre\nDofus Vulbis", CATALOG.items).slots).toEqual({ d1: 29136, d2: 6980 });
  });
});
