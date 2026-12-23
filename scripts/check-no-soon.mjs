// Fails if a visible "Bientôt" / "Soon" shows on the active games' pages, menus open included (lot 64, Martin 23/12).
// Usage: BASE=http://localhost:3000 NODE_PATH=$(npm root -g) node scripts/check-no-soon.mjs   (needs a running site)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE ?? "http://localhost:3000";
// Exceptions, each with its reason ("décision Martin + date"): none yet. CS2 and Valorant pages are decided separately.
const EXCEPTIONS = [];
const PAGES = (process.env.EXTRA ? process.env.EXTRA.split(",") : []).concat(["/", "/aoe4", "/aoe4/apprendre", "/aoe4/outils", "/aoe4/encyclopedie", "/pokemon-champions", "/pokemon-champions/pokemon", "/pokemon-champions/equipes", "/pokemon-champions/esport", "/lol", "/lol/champions", "/lol/tier-list", "/lol/esport", "/wow", "/wow/mythique-plus", "/wow/guides", "/wow/guides/builds", "/wow/pvp", "/wow/forever", "/wow/forever/guides", "/wow/forever/meta", "/wow/forever/outils", "/compte", "/pronostics"]);
const RE = /bient[oô]t|coming soon|\bsoon\b|prochainement/i;
const browser = await chromium.launch();
let bad = 0;
for (const prefix of ["", "/en"])
  for (const [w, h] of [[1280, 800], [390, 800]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addCookies([{ name: "1diff_sid", value: "x", url: BASE }]);
    const page = await ctx.newPage();
    for (const path of PAGES) {
      await page.goto(BASE + prefix + path, { waitUntil: "load", timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(700);
      // Open every tab menu on desktop, the « Plus » sheet on phones.
      if (w > 800) for (const tab of await page.locator("[data-game-tabs] a[aria-haspopup]").all()) await tab.hover({ timeout: 1500 }).catch(() => {});
      else await page.getByRole("button", { name: /^(Plus|More)$/ }).click({ timeout: 1500 }).catch(() => {});
      const hits = await page.evaluate((src) => {
        const re = new RegExp(src, "i");
        const out = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n; (n = walker.nextNode()); ) if (re.test(n.textContent.replace(/as soon as/gi, "")) && !["SCRIPT", "STYLE"].includes(n.parentElement.tagName)) out.push(n.textContent.trim().slice(0, 60));
        for (const e of document.querySelectorAll("[aria-label],[title]")) if (re.test((e.getAttribute("aria-label") ?? "") + (e.getAttribute("title") ?? ""))) out.push("attr: " + (e.getAttribute("aria-label") ?? e.getAttribute("title")));
        return out;
      }, RE.source);
      const left = hits.filter((t) => !EXCEPTIONS.some((x) => t.includes(x)));
      if (left.length) { bad++; console.log(prefix || "/fr", w, path, JSON.stringify(left.slice(0, 3))); }
    }
    await ctx.close();
  }
await browser.close();
console.log(bad ? `${bad} pages with a "soon"` : "no « Bientôt » found");
process.exit(bad ? 1 : 0);
