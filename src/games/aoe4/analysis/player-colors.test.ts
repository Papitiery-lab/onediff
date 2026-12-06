import { describe, expect, it } from "vitest";
import { colorsFor, GAME_COLORS, ORANGE } from "./player-colors";

describe("colorsFor", () => {
  it("keeps the game colours and puts the viewer in orange", () => {
    const c = colorsFor([{ profileId: 1, color: 2 }, { profileId: 2, color: 4 }, { profileId: 3, color: 1 }], 1);
    expect(c.get(1)).toBe(GAME_COLORS[ORANGE]);
    expect(c.get(2)).toBe(GAME_COLORS[4]);
    expect(c.get(3)).toBe(GAME_COLORS[1]);
  });
  it("gives the viewer's own colour to the player who had orange", () => {
    const c = colorsFor([{ profileId: 1, color: 2 }, { profileId: 2, color: ORANGE }], 1);
    expect(c.get(1)).toBe(GAME_COLORS[ORANGE]);
    expect(c.get(2)).toBe(GAME_COLORS[2]);
  });
  it("never gives two players the same colour, even without game colours", () => {
    const c = colorsFor([{ profileId: 1 }, { profileId: 2 }, { profileId: 3, color: 2 }, { profileId: 4, color: 2 }], 1);
    expect(new Set(c.values()).size).toBe(4);
  });
});
