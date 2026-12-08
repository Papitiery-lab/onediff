import { describe, expect, it } from "vitest";
import { formatOf } from "./format";

describe("formatOf", () => {
  it.each([
    ["Pokémon Champions Duo: my best team", "duo"],
    ["Champions Solo ranked climb to Master Ball", "solo"],
    ["VGC Regulation H finals", "vgc"],
    ["Team report", undefined],
  ])("%s -> %s", (t, f) => expect(formatOf(t)).toBe(f));
});
