import { beforeEach, describe, expect, it } from "vitest";
import { COMBO_MAX_PER_WINDOW, comboLimited, resetComboLimit } from "./combo-limit";

const P = "/aoe4/outils/compositions";

describe("combination pages ceiling", () => {
  beforeEach(resetComboLimit);
  it("never counts pages without a query string or other pages", () => {
    for (let i = 0; i < 500; i++) expect(comboLimited(P, "", 1000)).toBe(false);
    for (let i = 0; i < 500; i++) expect(comboLimited("/aoe4/civilisations", "?a=1", 1000)).toBe(false);
  });
  it("lets a normal use through and refuses a flood", () => {
    const results = Array.from({ length: COMBO_MAX_PER_WINDOW + 5 }, () => comboLimited(P, "?n1=french", 1000));
    expect(results.slice(0, COMBO_MAX_PER_WINDOW).every((r) => !r)).toBe(true);
    expect(results.slice(COMBO_MAX_PER_WINDOW).every(Boolean)).toBe(true);
  });
  it("starts over in the next 10 s window and covers the English pages", () => {
    for (let i = 0; i < COMBO_MAX_PER_WINDOW + 5; i++) comboLimited("/en" + P, "?n1=french", 1000);
    expect(comboLimited("/en" + P, "?n1=french", 1000)).toBe(true);
    expect(comboLimited("/en" + P, "?n1=french", 12_000)).toBe(false);
  });
});
