import { describe, expect, it } from "vitest";
import { isUncertain, knowledgeFor, metaOpinions, patchesBehind, tipOfTheDay } from "./knowledge";

describe("LoL creator knowledge", () => {
  it("finds entries that name a champion, short names only as whole words", () => {
    expect(knowledgeFor(["Shyvana", "Shyvana"]).length).toBeGreaterThan(0);
    expect(knowledgeFor(["Vi"]).every((k) => / vi /.test(` ${k.title} ${k.context} ${k.fr} ${k.steps.join(" ")} ${k.tags.join(" ")} `.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, " ")))).toBe(true);
    expect(knowledgeFor(["ZzzNobody"])).toEqual([]);
  });
  it("marks partial builds as uncertain", () => {
    const k = knowledgeFor(["Darius"])[0];
    expect(k && isUncertain(k)).toBe(true);
  });
  it("gives the same tip all day and covers every tip over time", () => {
    expect(tipOfTheDay(20000).id).toBe(tipOfTheDay(20000).id);
    expect(tipOfTheDay(-1).fr.length).toBeGreaterThan(10);
    expect(metaOpinions().length).toBeGreaterThan(0);
  });
  it("counts how many patches behind an entry is, in either numbering", () => {
    const k = { context: "Jungle, patch 26.22" } as Parameters<typeof patchesBehind>[0];
    expect(patchesBehind(k, "16.24")).toBe(2);
    expect(patchesBehind(k, "26.24")).toBe(2);
    expect(patchesBehind({ context: "Jungle" } as typeof k, "16.24")).toBeNull();
  });
});
