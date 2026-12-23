import { describe, expect, it } from "vitest";
import { defaultPreset } from "./presets";
import { speciesById } from "./dex";
import { emptyPoints, type SetData } from "./showdown";
import { threatReport } from "./threat-check";

describe("threatReport", () => {
  it("finds the threats that knock a frail Pokémon out and skips itself", () => {
    const sp = speciesById("garchomp")!;
    const threat = { id: "garchomp", preset: defaultPreset(sp) };
    const other = speciesById("dragonite")!;
    const t2 = { id: "dragonite", preset: defaultPreset(other) };
    const frail: SetData = { species: "garchomp", item: "", ability: sp.abilities[0], nature: "Hardy", moves: [], points: emptyPoints() };
    const r = threatReport([frail], [threat, t2]);
    expect(r).toHaveLength(1);
    expect(r[0].worst?.threat).toBe("dragonite");
    expect(r[0].worst!.maxPct).toBeGreaterThan(0);
    expect(r[0].ko.every((h) => h.maxPct >= 100)).toBe(true);
  });
});
