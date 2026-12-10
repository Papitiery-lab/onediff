import { describe, expect, it } from "vitest";
import { POKEMON_CHANNELS } from "./channels";

const keep = (title: string) => {
  const c = POKEMON_CHANNELS[0];
  return new RegExp(c.only!, "i").test(title) && !new RegExp(c.skip!, "i").test(title);
};
describe("Pokémon videos stay competitive", () => {
  it("keeps VGC doubles content", () => {
    expect(keep("My Pokémon Champions VGC team (Regulation M-D)")).toBe(true);
    expect(keep("Top 4 Worlds team report")).toBe(true);
    expect(keep("Comment monter sur la ladder en double Champions")).toBe(true);
  });
  it("drops fan, singles and other-game videos", () => {
    expect(keep("I drew all 151 Pokémon")).toBe(false);
    expect(keep("Champions singles ladder 1v1")).toBe(false);
    expect(keep("League of Legends jungle replay")).toBe(false);
    expect(keep("Pokémon Nuzlocke challenge")).toBe(false);
  });
});
