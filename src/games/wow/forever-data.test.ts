import { describe, expect, it } from "vitest";
import { money } from "./forever-data";

describe("money", () => {
  it("writes copper like the game", () => {
    expect(money(12345)).toBe("1 g 23 s 45 c");
    expect(money(500)).toBe("5 s");
    expect(money(7)).toBe("7 c");
    expect(money(0)).toBe("0 c");
  });
});
