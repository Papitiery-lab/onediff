import { afterEach, describe, expect, it } from "vitest";
import { setAnalysisLang } from "@/i18n/analysis-lang";
import { listing, sentence, variant } from "./phrasing";

const options: [string, string][] = [["un", "one"], ["deux", "two"], ["trois", "three"]];

describe("phrasing", () => {
  afterEach(() => setAnalysisLang("fr"));
  it("picks the same variant for the same seed, and spreads seeds over the variants", () => {
    expect(variant("1:2:bank", options)).toBe(variant("1:2:bank", options));
    const seen = new Set(Array.from({ length: 60 }, (_, i) => variant(`${i}:8916202:bank`, options)));
    expect(seen.size).toBe(3);
  });
  it("answers in the analysis language", () => {
    const fr = variant("seed", options);
    setAnalysisLang("en");
    expect(variant("seed", options)).toBe(options.find(([f]) => f === fr)![1]);
  });
  it("joins lists and capitalizes sentences", () => {
    expect(listing(["Algea"])).toBe("Algea");
    expect(listing(["Algea", "Drumz", "Papitiery"])).toBe("Algea, Drumz et Papitiery");
    expect(sentence("en Château")).toBe("En Château");
  });
});
