import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import fr from "../../messages/fr.json";

function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("messages", () => {
  it("French and English have the same keys", () => {
    expect(keys(en).sort()).toEqual(keys(fr).sort());
  });
  it("no text is left empty", () => {
    for (const cat of [fr, en]) {
      const empty = keys(cat).filter((k) => k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], cat) === "");
      expect(empty).toEqual([]);
    }
  });
});
