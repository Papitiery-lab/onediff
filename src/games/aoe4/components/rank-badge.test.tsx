import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import { RankBadge } from "./rank-badge";

const glyph = (level: string) => renderToStaticMarkup(
    <NextIntlClientProvider locale="fr" messages={{}}>
      <RankBadge level={level} />
    </NextIntlClientProvider>,
  ).match(/<path d="([^"]+)" fill="#fff" opacity="0.95"/)?.[1];

describe("RankBadge", () => {
  it("shows the division in the middle, so Conqueror III reads 3 and not 1", () => {
    const [c1, c2, c3] = ["conqueror_1", "conqueror_2", "conqueror_3"].map(glyph);
    expect(new Set([c1, c2, c3]).size).toBe(3);
    expect(new Set(["gold_1", "gold_2", "gold_3"].map(glyph)).size).toBe(3);
  });
});
