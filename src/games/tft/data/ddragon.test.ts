import { describe, expect, it } from "vitest";
import { cleanText, parseTft } from "./ddragon";

describe("TFT Data Dragon", () => {
  const data = parseTft("16.23.1", "fr", {
    champions: {
      data: {
        a: { id: "DA_19_Ahri", name: "Ahri", cost: 4, image: { full: "DA_19_Ahri.png" } },
        b: { id: "DA_AkaliKDA19", name: "Akali", cost: 5, image: { full: "k.png" } },
        c: { id: "DA_Akali_TrueDamage19", name: "Akali", cost: 5, image: { full: "t.png" } },
        d: { id: "DA_Annie19", name: "Annie", cost: 1, image: { full: "DA_Annie19.png" } },
      },
    },
  });

  it("reads the set and the patch", () => {
    expect(data.set).toBe(19);
    expect(data.patch).toBe("16.23");
  });

  it("sorts by cost and lists a champion once", () => {
    expect(data.champions.map((c) => c.name)).toEqual(["Annie", "Ahri", "Akali"]);
    expect(data.champions[0].icon).toBe("https://ddragon.leagueoflegends.com/cdn/16.23.1/img/tft-champion/DA_Annie19.png");
  });

  it("strips Riot markup from descriptions", () => {
    expect(cleanText("Gagnez 7 PO.\r\n\r\n<rules>Avec 7 actifs !</>")).toBe("Gagnez 7 PO. Avec 7 actifs !");
  });
});
