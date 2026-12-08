import { describe, expect, it } from "vitest";
import { popularLoadout } from "./loadout";

const p = (enchant: string, gem: string, talents: string[]) => ({ gear: [{ slot: "FINGER_1", enchant, gems: [gem] }, { slot: "BACK", enchant: null, gems: [] }], talents: talents.map((name, i) => ({ id: i + 1, name })) });

describe("popularLoadout", () => {
  it("counts enchants per slot, gems and talents among the players", () => {
    const r = popularLoadout([p("Maîtrise", "Rubis", ["A", "B"]), p("Maîtrise", "Rubis", ["A"]), p("Hâte", "Saphir", ["A", "C"])]);
    expect(r.players).toBe(3);
    expect(r.enchants).toEqual([{ slot: "FINGER_1", best: [{ name: "Maîtrise", count: 2, share: 2 / 3 }, { name: "Hâte", count: 1, share: 1 / 3 }] }]);
    expect(r.gems[0]).toMatchObject({ name: "Rubis", count: 2 });
    expect(r.talents[0]).toMatchObject({ name: "A", count: 3, share: 1 });
  });
  it("handles no players", () => expect(popularLoadout([]).enchants).toEqual([]));
});
