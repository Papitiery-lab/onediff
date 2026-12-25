import { describe, expect, it } from "vitest";
import { cleanGameText } from "./game-text";
import { cleanEnchant } from "./pvp-builds";

describe("cleanGameText", () => {
  it("drops colour and icon codes and keeps the words", () => {
    expect(cleanGameText("|cnIQ4:Sunfire Silk Spellthread|r |A:Professions-ChatIcon-Quality-Tier3:20:20|a")).toBe("Sunfire Silk Spellthread");
    expect(cleanGameText("|cff00ff00Speed|r")).toBe("Speed");
    expect(cleanGameText("Plain: text")).toBe("Plain: text");
  });
  it("gives a clean enchant name when the colour comes before or after the label", () => {
    expect(cleanEnchant("Enchanted: |cnIQ4:Sunfire Silk Spellthread|r")).toBe("Sunfire Silk Spellthread");
    expect(cleanEnchant("|cnIQ4:Enchanté : Fil ensorcelé|r")).toBe("Fil ensorcelé");
  });
});
