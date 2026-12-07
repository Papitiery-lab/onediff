import { expect, it } from "vitest";
import { speciesLoose } from "@/games/pokemon/dex";
it("loose", () => {
  for (const [n, id] of [["Staraptor Mega", "staraptormega"], ["Hisuian Samurott", "samurotthisui"], ["Samurott Hisui", "samurotthisui"], ["Indeedee Female", "indeedeef"], ["Basculegion (M)", "basculegion"], ["Charizard Mega Y", "charizardmegay"], ["Rotom Wash", "rotomwash"], ["Alolan Ninetales", "ninetalesalola"]])
    expect(speciesLoose(n)?.id, n).toBe(id);
});
