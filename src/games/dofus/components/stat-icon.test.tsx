import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { STAT_KEYS } from "../model";
import { StatIcon, hasStatIcon } from "./stat-icon";

describe("stat icons", () => {
  it("has a drawing for every stat, and no two alike", () => {
    const seen = new Map<string, string>();
    for (const k of [...STAT_KEYS, "surv", "neutral", "weaponPower"]) {
      expect(hasStatIcon(k), k).toBe(true);
      const svg = renderToStaticMarkup(<StatIcon k={k} />);
      expect(seen.get(svg), `${k} looks like ${seen.get(svg)}`).toBeUndefined();
      seen.set(svg, k);
    }
  });
});
