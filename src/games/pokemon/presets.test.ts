import { describe, expect, it } from "vitest";
import { defaultPreset, parseSpread, presetFromMeta } from "./presets";
import { speciesById } from "./dex";

describe("presets", () => {
  it("reads a spread", () => {
    expect(parseSpread("Adamant:2/32/0/0/0/32")).toEqual({ nature: "Adamant", points: { hp: 2, atk: 32, def: 0, spa: 0, spd: 0, spe: 32 } });
    expect(parseSpread("Nope:1/2")).toBeNull();
  });
  it("builds the usual set from the ladder", () => {
    const meta = {
      name: "Sneasler", abilities: [["Unburden", 80]], items: [["White Herb", 40], ["Focus Sash", 20]], spreads: [["Adamant:2/32/0/0/0/32", 26]],
      moves: [["Close Combat", 99], ["Protect", 72], ["Dire Claw", 70], ["Fake Out", 48], ["Rock Slide", 28]], teammates: [],
    };
    const p = presetFromMeta(speciesById("sneasler")!, meta as never);
    expect(p).toMatchObject({ item: "whiteherb", ability: "Unburden", nature: "Adamant", from: "meta" });
    expect(p.moves).toEqual(["closecombat", "direclaw", "fakeout", "rockslide"]);
  });
  it("falls back to a default set", () => {
    const p = defaultPreset(speciesById("garchomp")!);
    expect(p.moves.length).toBeGreaterThan(1);
    expect(p.points.atk).toBe(32);
    expect(presetFromMeta(speciesById("garchomp")!, undefined).from).toBe("default");
  });
});
