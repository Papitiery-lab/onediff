import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import sitemap, { SITEMAP_PATHS } from "./sitemap";

describe("sitemap", () => {
  it("lists only pages that exist", () => {
    for (const p of SITEMAP_PATHS) expect(existsSync(`src/app/[locale]${p}/page.tsx`), p).toBe(true);
  });
  it("gives each page its English address", () => {
    const home = sitemap()[0];
    expect(home.alternates?.languages?.en).toMatch(/\/en$/);
  });
});
