import { describe, expect, it } from "vitest";
import { diffChampion, flattenBin, formatRanks, humanize, labelFor, slotOf } from "./patch-diff";

const bin = (q: number[], cd: number[], ratio: number, cherry = 1) => ({
  "Characters/Syndra/Spells/SyndraQAbility/SyndraQ": {
    mSpell: {
      DataValues: [
        { name: "BaseDamage", values: q },
        { name: "CherryBonus", values: [cherry] },
      ],
      Cooldown: { values: cd },
      mSpellCalculations: {
        TotalDamage: { mFormulaParts: [{ mDataValue: "BaseDamage" }, { __type: "StatByCoefficientCalculationPart", mCoefficient: ratio }] },
      },
    },
  },
  "Characters/Syndra/Spells/SyndraEAbility/SyndraE5": {
    mSpell: { Cooldown: { values: cd } },
  },
});

describe("changements de patch", () => {
  it("compare deux patchs et dit si c'est un renforcement", () => {
    const before = flattenBin(bin([0, 55, 90, 125, 160, 195, 230], [7, 7, 7, 7, 7, 7, 7], 0.7));
    const after = flattenBin(bin([0, 60, 95, 130, 165, 200, 235], [7, 8, 8, 8, 8, 8, 8], 0.75, 2));
    const d = diffChampion(before, after, () => 5);
    expect(d.find((c) => c.name === "BaseDamage")).toMatchObject({
      label: "Dégâts de base",
      before: "55/90/125/160/195",
      after: "60/95/130/165/200",
      effect: "up",
    });
    expect(d.find((c) => c.name === "Cooldown")).toMatchObject({ before: "7", after: "8", effect: "down" });
    expect(d.find((c) => c.name === "ratio:TotalDamage")).toMatchObject({ before: "70 %", after: "75 %", effect: "up" });
    // Arena values are ignored, and the cooldown copied in SyndraE5 is shown once.
    expect(d.some((c) => c.name.startsWith("Cherry"))).toBe(false);
    expect(d.filter((c) => c.name === "Cooldown")).toHaveLength(1);
  });

  it("met en forme les rangs et les noms", () => {
    expect(formatRanks([0, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8], 5, true)).toBe("80 %");
    expect(formatRanks([0, 100, 200, 300, 0], 3)).toBe("100/200/300");
    expect(humanize("TibbersAttackDamage")).toBe("Tibbers attack damage");
    expect(labelFor("TibbersAttackDamage")).toBe("Dégâts (tibbers attack)");
    expect(labelFor("BaseDamageInitial")).toBe("Base damage initial");
    expect(labelFor("ratio:Damage")).toBe("Ratio, dégâts");
    expect(labelFor("APRatioSubsequent")).toBe("Ap ratio subsequent");
  });

  it("retrouve le sort à partir du nom dans les fichiers du jeu", () => {
    const ids = [
      { id: "SyndraQ", slot: "Q" },
      { id: "SyndraE", slot: "E" },
    ];
    expect(slotOf("SyndraE5", ids)).toBe("E");
    expect(slotOf("YorickPassive", ids)).toBe("P");
    expect(slotOf("GnarBigQ", ids)).toBeUndefined();
  });
});
