import { describe, expect, it } from "vitest";
import { parseBracket } from "./blizzard";

describe("parseBracket", () => {
  it("reads the fixed brackets", () => {
    expect(parseBracket("3v3")).toEqual({ kind: "3v3", spec: null });
    expect(parseBracket("rbg")).toEqual({ kind: "rbg", spec: null });
  });
  it("reads Shuffle and Blitz per specialization, including two-word classes", () => {
    expect(parseBracket("shuffle-mage-fire")).toEqual({ kind: "shuffle", spec: "Fire Mage" });
    expect(parseBracket("blitz-death-knight-blood")).toEqual({ kind: "blitz", spec: "Blood Death Knight" });
    expect(parseBracket("shuffle-demon-hunter-havoc")).toEqual({ kind: "shuffle", spec: "Havoc Demon Hunter" });
  });
  it("refuses anything else", () => expect(parseBracket("tournament")).toBeNull());
});
