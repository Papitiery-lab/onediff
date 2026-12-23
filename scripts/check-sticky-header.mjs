// Measures, on long pages scrolled down, the gap between the bottom of the site header and the top of the stuck game tabs bar
// (0 px expected). Usage: BASE=http://localhost:3000 node scripts/check-sticky-header.mjs  (needs a running site and playwright)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE ?? "http://localhost:3000";
const PAGES = ["/aoe4/encyclopedie/conseils", "/aoe4/outils/simulateur", "/aoe4/notes-de-version", "/pokemon/pokedex", "/lol/tier-list", "/wow/guides", "/sc2/classements", "/wow/forever/guides"];
const SIZES = [[1280, 800], [1920, 1000], [390, 800]];
const browser = await chromium.launch();
let bad = 0;
for (const theme of ["light", "dark"])
  for (const [w, h] of SIZES)
    for (const standalone of [false, true]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      await ctx.addCookies([{ name: "1diff_sid", value: "x", url: BASE }]);
      await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
      if (standalone) await ctx.addInitScript(() => { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (q.includes("standalone") ? { ...mm("(min-width:0px)"), matches: true, media: q } : mm(q)); });
      const page = await ctx.newPage();
      for (const path of PAGES) {
        await page.goto(BASE + path, { waitUntil: "networkidle" }).catch(() => {});
        await page.evaluate(() => window.scrollTo(0, 1600));
        await page.waitForTimeout(300);
        const r = await page.evaluate(() => {
          const header = document.querySelector(".site-header")?.getBoundingClientRect();
          const tabs = document.querySelector("[data-game-tabs]")?.getBoundingClientRect();
          return header && tabs && getComputedStyle(document.querySelector("[data-game-tabs]")).position === "sticky" ? tabs.top - header.bottom : null;
        });
        if (r !== null && Math.abs(r) > 0.5) { bad++; console.log(`GAP ${r.toFixed(1)} px`, theme, w, standalone ? "standalone" : "browser", path); }
      }
      await ctx.close();
    }
await browser.close();
console.log(bad ? `${bad} gaps` : "no gap");
process.exit(bad ? 1 : 0);
