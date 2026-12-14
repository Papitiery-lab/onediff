import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import sitemap, { SITEMAP_PATHS } from "./sitemap";

describe("sitemap", () => {
  it("lists only pages that exist", () => {
    for (const p of SITEMAP_PATHS) expect(existsSync(`src/app/[locale]${p}/page.tsx`), p).toBe(true);
  });
  it("lists every civilization guide", async () => {
    const urls = (await sitemap()).map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/aoe4/encyclopedie/civilisations/french"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/aoe4/encyclopedie/unites"))).toBe(true);
  });
  it("gives each page its English address", async () => {
    const home = (await sitemap())[0];
    expect(home.alternates?.languages?.en).toMatch(/\/en$/);
  });
});
