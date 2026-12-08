import { describe, expect, it } from "vitest";
import { goalProgress, parseCharacter, readGoal } from "./model";

describe("parseCharacter", () => {
  it("reads name-realm", () => expect(parseCharacter("algea-vivelune")).toEqual({ region: "eu", realm: "vivelune", name: "algea" }));
  it("reads a space and a several-word realm", () => expect(parseCharacter("Algea Les Sentinelles")).toEqual({ region: "eu", realm: "les-sentinelles", name: "Algea" }));
  it("reads name (realm)", () => expect(parseCharacter("Algea (Hyjal)", "us")).toEqual({ region: "us", realm: "hyjal", name: "Algea" }));
  it("reads an armory address", () => {
    expect(parseCharacter("https://worldofwarcraft.blizzard.com/fr-fr/forever/eu/armory/character/algea-vivelune")).toEqual({ region: "eu", realm: "vivelune", name: "algea" });
    expect(parseCharacter("https://worldofwarcraft.blizzard.com/fr-fr/character/eu/hyjal/algea")).toEqual({ region: "eu", realm: "hyjal", name: "algea" });
  });
  it("reads a murlok.io address", () => {
    expect(parseCharacter("https://murlok.io/character/eu/blackrock/smitedk/pvp")).toEqual({ region: "eu", realm: "blackrock", name: "smitedk" });
    expect(parseCharacter("murlok.io/character/eu/gordunni/%D0%B0%D1%80%D1%81%D1%82%D0%B0%D0%BD%D1%85/pve")).toEqual({ region: "eu", realm: "gordunni", name: "арстанх" });
  });
  it("reads a raider.io address", () => expect(parseCharacter("https://raider.io/characters/eu/chants-eternels/Algea?x=1")).toEqual({ region: "eu", realm: "chants-eternels", name: "Algea" }));
  it("reads an address pasted with a raw Cyrillic name", () => expect(parseCharacter("https://murlok.io/character/eu/gordunni/арстанх/pve")?.name).toBe("арстанх"));
  it("folds accents and apostrophes of a realm", () => {
    expect(parseCharacter("Algea (Chants éternels)")).toEqual({ region: "eu", realm: "chants-eternels", name: "Algea" });
    expect(parseCharacter("Algea Kael'thas")?.realm).toBe("kaelthas");
  });
  it("keeps an accented name", () => expect(parseCharacter("Élyndra-Hyjal")?.name).toBe("Élyndra"));
  it("refuses a lone word", () => expect(parseCharacter("algea")).toBeNull());
});

describe("goalProgress", () => {
  it("counts what is missing", () => expect(goalProgress(3000, 3600)).toMatchObject({ missing: 600, reached: false }));
  it("stops at the goal", () => expect(goalProgress(3700, 3600)).toMatchObject({ missing: 0, share: 1, reached: true }));
  it("reads a goal from the address", () => {
    expect(readGoal("3200")).toBe(3200);
    expect(readGoal("abc")).toBe(3600);
  });
});
