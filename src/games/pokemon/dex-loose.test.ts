import { expect, it } from "vitest";
import { speciesLoose } from "@/games/pokemon/dex";
it("loose", () => {
  for (const [n, id] of [["Staraptor Mega", "staraptormega"], ["Hisuian Samurott", "samurotthisui"], ["Samurott Hisui", "samurotthisui"], ["Indeedee Female", "indeedeef"], ["Basculegion (M)", "basculegion"], ["Charizard Mega Y", "charizardmegay"], ["Rotom Wash", "rotomwash"], ["Alolan Ninetales", "ninetalesalola"]])
    expect(speciesLoose(n)?.id, n).toBe(id);
});
it("reads the names Limitless writes for Floette and the gender symbols", () => {
  expect(speciesLoose("Eternal Flower Floette")?.id).toBe("floettemega");
  expect(speciesLoose("Indeedee ♀")?.id).toBe("indeedeef");
  expect(speciesLoose("Indeedee ♂")?.id).toBe("indeedee");
});
