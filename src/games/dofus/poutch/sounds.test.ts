import { describe, expect, it } from "vitest";
import { recipe, soundOf, type Sound } from "./sounds";

const ALL: Sound[] = ["earth", "fire", "water", "air", "neutral", "bonus", "summon", "trap", "step", "turn", "no"];

describe("the sounds of a fight", () => {
  it("stays short and quiet for every sound", () => {
    for (const s of ALL) {
      const notes = recipe(s);
      expect(notes.length).toBeGreaterThan(0);
      for (const n of notes) {
        expect(n.at + n.length).toBeLessThanOrEqual(1);
        expect(n.volume).toBeLessThanOrEqual(0.3);
        expect(n.from).toBeGreaterThanOrEqual(20);
        expect(n.to).toBeGreaterThanOrEqual(20);
      }
    }
  });
  it("gives each element its own", () => {
    expect(new Set((["earth", "fire", "water", "air", "neutral"] as const).map((s) => JSON.stringify(recipe(s)))).size).toBe(5);
  });
  it("picks the sound from what the cast did", () => {
    expect(soundOf({ refused: true, el: "fire", kind: "hit" })).toBe("no");
    expect(soundOf({ el: "fire", kind: "hit" })).toBe("fire");
    expect(soundOf({ el: null, kind: "hit" })).toBe("neutral");
    expect(soundOf({ el: null, kind: "summon" })).toBe("summon");
    expect(soundOf({ el: null, kind: "bonus" })).toBe("bonus");
  });
});
