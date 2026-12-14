import { describe, expect, it } from "vitest";
import { playerDoors, visitorDoors } from "./home-doors";

describe("home doors", () => {
  it("follows the linked games of a player", () => {
    const d = playerDoors(["sc2", "aoe4"], "/sc2/joueurs/1");
    expect(d.map((x) => [x.game, x.kind])).toEqual([["sc2", "lastGame"], ["aoe4", "meta"], ["aoe4", "competition"]]);
  });
  it("uses the same game when only one is linked", () => {
    expect(playerDoors(["sc2"]).map((x) => x.kind)).toEqual(["analyse", "meta", "competition"]);
  });
  it("never offers LoL or TFT to visitors, and shows three different games", () => {
    for (let day = 0; day < 30; day++) {
      const d = visitorDoors(day);
      expect(d).toHaveLength(3);
      expect(new Set(d.map((x) => x.game)).size).toBe(3);
      expect(d.every((x) => x.game !== "lol" && x.game !== "tft")).toBe(true);
    }
  });
});
