import { describe, expect, it } from "vitest";
import { buildPartners, suggestFor } from "./partners";
import type { Meta } from "./stats/smogon";

const meta: Meta = {
  month: "2026-11", format: "x", cutoff: 1630, battles: 1,
  mons: [
    { name: "Incineroar", rank: 1, usage: 50, abilities: [], items: [], spreads: [], moves: [], teammates: [["Garchomp", 40], ["Sinistcha", 30]] },
    { name: "Garchomp", rank: 2, usage: 40, abilities: [], items: [], spreads: [], moves: [], teammates: [["Incineroar", 45], ["Kingambit", 35]] },
  ],
};

describe("teammate suggestions", () => {
  it("adds up what the team's members are played with, without the members", () => {
    const p = buildPartners(meta, []);
    const s = suggestFor(["incineroar", "garchomp"], p);
    expect(s.map((x) => x.id)).toEqual(["kingambit", "sinistcha"]);
    expect(suggestFor([], p).map((x) => x.id)).toEqual(["incineroar", "garchomp"]);
  });
  it("falls back on the reference teams", () => {
    const p = buildPartners(null, [["Pelipper", "Archaludon", "Garchomp"], ["Pelipper", "Archaludon", "Incineroar"]]);
    expect(suggestFor(["pelipper"], p)[0]).toMatchObject({ id: "archaludon", score: 100 });
  });
});
