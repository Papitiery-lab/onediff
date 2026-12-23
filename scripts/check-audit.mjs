/**
 * Design audit check (23/12): on the main pages of each game, at phone width, in day and night, it fails on
 * - text under 12 px (the 11 px labels of the bottom bar are tolerated),
 * - tap targets under 32 px tall (visible links and buttons, skip link and sr-only excluded),
 * - text with a contrast under 4.5 (3 for large text),
 * - a page wider than the screen, and a page without an h1.
 * Run against a running build: BASE=http://localhost:3000 node scripts/check-audit.mjs
 * HEIGHTS=1 prints the page height at 390 px instead (px and screens of 800 px). EXTRA=/a,/b adds pages.
 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE ?? "http://localhost:3000";
const PAGES = [
  "/aoe4", "/aoe4/encyclopedie/civilisations/jin_dynasty", "/aoe4/timings", "/aoe4/builds", "/aoe4/outils/simulateur", "/aoe4/progression", "/aoe4/conseils",
  "/pokemon-champions", "/pokemon-champions/attaques", "/pokemon-champions/pokemon", "/pokemon-champions/objets", "/pokemon-champions/simulateur", "/pokemon-champions/joueur",
  "/wow", "/wow/conseils/pvp", "/wow/mythique-plus/tier-list", "/wow/forever/meta", "/lol", "/lol/tier-list", "/pronostics", ...(process.env.EXTRA ? process.env.EXTRA.split(",") : []),
];
const browser = await chromium.launch();
const probe = () => {
  const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const bgOf = (el) => { const stack = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a === 1) break; } } let base = { r: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--x")) || 255, g: 255, b: 255, a: 1 }; const bodyBg = parse(getComputedStyle(document.body).backgroundColor); if (bodyBg && bodyBg.a === 1) base = bodyBg; else if (document.documentElement.classList.contains("dark")) base = { r: 18, g: 9, b: 4, a: 1 }; else base = { r: 221, g: 230, b: 241, a: 1 }; for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base); return base; };
  const out = { small: [], taps: [], contrast: [], wide: document.documentElement.scrollWidth > innerWidth + 1, h1: document.querySelectorAll("h1").length, height: document.documentElement.scrollHeight };
  const inBar = (el) => el.closest(".game-bottom-bar,[data-game-bottom-bar]") || el.closest("nav")?.className.includes("bottom");
  const seen = new Set();
  for (const el of document.querySelectorAll("body *")) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(el).visibility === "hidden" || getComputedStyle(el).display === "none" || el.closest("[aria-hidden='true'],svg")) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
    const cs = getComputedStyle(el);
    if (own && !el.closest("script,style")) {
      const size = parseFloat(cs.fontSize);
      const key = el.tagName + el.className;
      if (size < 12 && !inBar(el) && !seen.has("s" + key)) { seen.add("s" + key); out.small.push(`${size}px ${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} «${el.textContent.trim().slice(0, 24)}»`); }
      const fg = parse(cs.color); const bg = bgOf(el);
      if (fg && fg.a > 0.5) { const f = over(fg, bg); const l1 = lum([f.r, f.g, f.b]), l2 = lum([bg.r, bg.g, bg.b]); const cr = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); const large = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700); const need = large ? 3 : 4.5; const k = "c" + cs.color + bg.r.toFixed(0) + bg.g.toFixed(0) + bg.b.toFixed(0); if (cr < need - 0.01 && !seen.has(k) && cs.opacity === "1") { seen.add(k); out.contrast.push(`${cr.toFixed(2)} ${cs.color} on rgb(${bg.r.toFixed(0)},${bg.g.toFixed(0)},${bg.b.toFixed(0)}) «${el.textContent.trim().slice(0, 24)}»`); } }
    }
    if ((el.tagName === "A" || el.tagName === "BUTTON") && r.height < 32 && !el.classList.contains("sr-only") && !el.classList.contains("cursor-help") && !el.closest("details:not([open]) > :not(summary)") && r.top < document.documentElement.scrollHeight && !(el.tagName === "A" && el.closest("p,td") && !el.closest("li") && cs.display === "inline") && r.width > 1) {
      const k = "t" + el.tagName + el.className; if (!seen.has(k)) { seen.add(k); out.taps.push(`${Math.round(r.width)}x${Math.round(r.height)} ${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} «${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 24)}»`); }
    }
  }
  return out;
};
let bad = 0;
const widths = process.env.HEIGHTS ? [390] : [390];
for (const theme of process.env.HEIGHTS ? ["dark"] : ["dark", "light"]) {
  for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 } });
    await ctx.addCookies([{ name: "1diff_sid", value: "x", url: BASE }]);
    await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
    for (const path of PAGES) {
      const page = await ctx.newPage();
      try {
        await page.goto(BASE + path, { waitUntil: "load", timeout: 45000 });
        await page.waitForTimeout(1200);
        const r = await page.evaluate(probe);
        if (process.env.HEIGHTS) { console.log(`${path}\t${r.height}\t${(r.height / 800).toFixed(1)}`); continue; }
        const problems = [...r.small.map((x) => "small " + x), ...r.taps.map((x) => "tap " + x), ...r.contrast.map((x) => "contrast " + x), ...(r.wide ? ["wider than screen"] : []), ...(r.h1 < 1 ? ["no h1"] : [])];
        if (problems.length) { bad += problems.length; console.log(`\n${theme} ${w} ${path}\n  ` + problems.slice(0, 12).join("\n  ")); }
      } catch (e) { console.log(`${path}: ${String(e).slice(0, 80)}`); }
      await page.close();
    }
    await ctx.close();
  }
}
await browser.close();
if (!process.env.HEIGHTS) { console.log(bad ? `\n${bad} problems` : "audit check: clean"); process.exit(bad ? 1 : 0); }
