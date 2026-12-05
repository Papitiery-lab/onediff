import { describe, expect, it } from "vitest";
import { pickPro, profileFromLinks } from "./pros";

describe("pros", () => {
  const players = [
    { name: "Beasty", profile_id: 1270139, liquipedia_name: "Beastyqt" },
    { name: "MarineLorD", profile_id: 1102458, liquipedia_name: "MarineLorD" },
  ];
  it("finds a pro by Liquipedia name, then display name", () => {
    expect(pickPro("beastyqt", players)).toBe(1270139);
    expect(pickPro("Beasty", players)).toBe(1270139);
    expect(pickPro("MarineLorD", players)).toBe(1102458);
    expect(pickPro("Unknown", players)).toBeNull();
  });
  it("reads an aoe4world link from the Liquipedia page", () => {
    expect(profileFromLinks([{ url: "https://www.twitch.tv/x" }, { url: "https://aoe4world.com/players/1102458-MarineLorD" }])).toBe(1102458);
    expect(profileFromLinks([])).toBeNull();
  });
});
