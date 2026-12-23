// Measures, on long pages scrolled down, the gap between the bottom of the site header and the top of the stuck game tabs bar
// (0 px expected). Usage: BASE=http://localhost:3000 node scripts/check-sticky-header.mjs  (needs a running site and playwright)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE ?? "http://localhost:3000";
const PAGES = ["/aoe4/encyclopedie/conseils", "/aoe4/outils/simulateur", "/aoe4/notes-de-version", "/pokemon/pokedex", "/lol/tier-list", "/wow/guides", "/sc2/classements", "/wow/forever/guides"];
const SIZES = [[1280, 800], [1920, 1000], [390, 800]];
const browser = await chromium.launch();
let bad = 0;
// Pages with layers of their own: the open tab menu must sit above them, opaque.
const LAYERED = ["/aoe4/builds/editeur", "/aoe4/outils/draft", "/aoe4/outils/simulateur", "/aoe4/outils/cartes", "/aoe4/encyclopedie/conseils"];
const BEFORE = process.env.SIMULATE_OLD === "1"; // puts the tabs back on the old z-20 to show the check catches it
const MENU_ONLY = process.env.MENU_ONLY === "1";
for (const theme of MENU_ONLY ? [] : ["light", "dark"])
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
for (const theme of ["light", "dark"])
  for (const [w, h] of [[1280, 800]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addCookies([{ name: "1diff_sid", value: "x", url: BASE }]);
    await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
    const page = await ctx.newPage();
    for (const path of LAYERED) {
      await page.goto(BASE + path, { waitUntil: "load", timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1200);
      if (BEFORE) await page.addStyleTag({ content: "[data-game-tabs]{z-index:20 !important}" });
      // A page element at the highest page layer, laid over where the menu opens (what the editor's own menus and bars do).
      await page.evaluate(() => {
        const p = document.createElement("div");
        p.style.cssText = "position:fixed;left:0;top:150px;width:100vw;height:500px;z-index:var(--z-popover,25);background:rgba(255,0,0,.2);pointer-events:auto";
        p.dataset.probe = "1";
        (document.querySelector("main") ?? document.body).append(p);
      });
      await page.getByRole("link", { name: /^Apprendre/ }).first().hover({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        const ul = document.querySelector('ul[id^="menu-"]');
        if (!ul) return { missing: true };
        const b = ul.getBoundingClientRect();
        const el = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        const m = getComputedStyle(ul).backgroundColor.match(/[\d.]+/g) ?? [];
        return { inside: !!el && ul.contains(el), alpha: m.length > 3 ? Number(m[3]) : 1 };
      });
      if (r.missing) continue;
      if (!r.inside || r.alpha < 1) { bad++; console.log("MENU not on top/opaque", theme, w, path, JSON.stringify(r)); }
    }
    await ctx.close();
  }
await browser.close();
console.log(bad ? `${bad} gaps` : "no gap");
process.exit(bad ? 1 : 0);
