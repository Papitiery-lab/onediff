import { describe, expect, it } from "vitest";
import { seoAlternates, seoMetadata } from "./seo";

describe("seo", () => {
  it("points each language to its own address and both to each other", () => {
    expect(seoAlternates("/aoe4/builds", "fr")).toEqual({
      canonical: "/aoe4/builds",
      languages: { fr: "/aoe4/builds", en: "/en/aoe4/builds", "x-default": "/aoe4/builds" },
    });
    expect(seoAlternates("/aoe4/builds", "en")?.canonical).toBe("/en/aoe4/builds");
    expect(seoAlternates("", "fr")?.canonical).toBe("/");
  });
  it("keeps the home title whole and can keep a page out of search results", () => {
    expect(seoMetadata({ path: "", locale: "fr", title: "1DIFF", description: "d", absoluteTitle: true }).title).toEqual({ absolute: "1DIFF" });
    expect(seoMetadata({ path: "/x", locale: "fr", title: "X", description: "d", noindex: true }).robots).toEqual({ index: false, follow: true });
  });
});
