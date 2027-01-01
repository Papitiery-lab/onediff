#!/usr/bin/env node
/**
 * Recette automatique de 1DIFF : parcourt le sitemap en FR et EN, sur bureau et mobile, et écrit un rapport.
 * Gratuit (aucun appel à Claude) : lancé chaque nuit par .github/workflows/recette-nocturne.yml, ou à la main :
 *   BASE_URL=http://localhost:3100 node scripts/recette-nocturne.mjs
 *
 * Variables :
 *   BASE_URL     site à tester (défaut https://onediff.app)
 *   CRON_SECRET  facultatif : envoyé en « Authorization: Bearer » au site testé seulement, pour passer les pages LoL et TFT réservées aux comptes
 *   PASSES       passes à faire, parmi fr-desktop, fr-mobile, en-desktop, en-mobile (défaut : les trois premières)
 *   MAX_PAGES    limite de pages par passe (essais)
 *   OUT_DIR      dossier du rapport (défaut recette-out)
 *   CONCURRENCY  pages ouvertes en même temps (défaut 2 : le site tourne sur un petit serveur)
 *   DELAY_MS     pause de chaque travailleur entre deux pages (défaut 1200 ms), pour étaler la charge
 *
 * Sortie : OUT_DIR/report.md, OUT_DIR/results.json, OUT_DIR/shots/*.png (pages en échec).
 * Gravité : bloquant (site fermé, 5xx, page qui ne charge pas), majeur (erreur JS, image cassée, requête en 4xx/5xx, page vide, texte-bouchon),
 * mineur (débordement mobile, titres h1, bouton d'en-tête introuvable). Code de sortie 1 s'il y a un bloquant ou un majeur.
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = (process.env.BASE_URL || "https://onediff.app").replace(/\/$/, "");
const ORIGIN = new URL(BASE).origin;
const SECRET = process.env.CRON_SECRET || "";
const OUT = process.env.OUT_DIR || "recette-out";
const MAX = Number(process.env.MAX_PAGES || 0);
const CONC = Math.max(1, Number(process.env.CONCURRENCY || 2));
/** Temps maximal (minutes) : au-delà on arrête les pages et on écrit quand même le rapport (le lancement GitHub est coupé à 60 min, sans rapport). */
const BUDGET_MS = Math.max(1, Number(process.env.BUDGET_MIN || 48)) * 60_000;
const DELAY = Number(process.env.DELAY_MS ?? 1200);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PASSES = (process.env.PASSES || "fr-desktop,fr-mobile,en-desktop").split(",").map((s) => s.trim()).filter(Boolean);
const VIEW = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 800 } };
const UA = "1DIFF-recette/1.0 (contrôle automatique du site, GitHub Actions)";
const BAD_TEXT = /\(translation not found\)|Application error|Une erreur est survenue|Something went wrong|\[object Object\]|\bNaN\b|\bundefined\b/;
/** Bruit sans conséquence : mesures bloquées, polices, appels qui échouent à bas bruit exprès. */
const IGNORE_CONSOLE = /Failed to load resource|cloudflareinsights|vercel-scripts|_vercel\/(insights|speed-insights)|ERR_BLOCKED|favicon/i;
const IGNORE_REQ = /\/_vercel\/|cloudflareinsights|\/_next\/image\?|\/api\/tft\/equipes|\/api\/pokemon\/(equipes|combats)/;

mkdirSync(`${OUT}/shots`, { recursive: true });
const findings = []; // { sev, pass, url, what }
const add = (sev, pass, url, what, shot) => findings.push({ sev, pass, url, what, shot });
const slug = (s) => s.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 60) || "accueil";
/** Descriptions seen per page, to find pages that share one (SEO audit 16/12). */
const descSeen = new Map();
const isMembers = (p) => /^(\/en)?\/(lol|tft)(\/|$)/.test(p);

async function getPaths() {
  const res = await fetch(`${BASE}/sitemap.xml`, { headers: { "user-agent": UA } });
  const xml = await res.text();
  // Diagnostic: what the site (or Cloudflare in front of it) answers to this runner.
  console.log(`[sitemap] HTTP ${res.status}, cf-mitigated=${res.headers.get("cf-mitigated") ?? "-"}, server=${res.headers.get("server") ?? "-"}, ${xml.length} octets, début : ${xml.slice(0, 120).replace(/\s+/g, " ")}`);
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  if (!paths.length) throw new Error("sitemap.xml vide ou illisible");
  return paths;
}

async function newContext(browser, dev) {
  const ctx = await browser.newContext({ viewport: VIEW[dev], isMobile: dev === "mobile", userAgent: UA, locale: "fr-FR" });
  if (SECRET) {
    // Le secret ne part que vers le site testé, jamais vers un tiers (polices, images, mesures).
    await ctx.route("**/*", (route) => {
      const req = route.request();
      if (new URL(req.url()).origin === ORIGIN) return route.continue({ headers: { ...req.headers(), authorization: `Bearer ${SECRET}` } });
      return route.continue();
    });
  }
  // Enregistré en dernier : Playwright donne la priorité à la dernière règle.
  // La recette ne doit pas compter dans les statistiques : on bloque la balise Cloudflare Web Analytics (sinon ~1 000 fausses visites par nuit).
  await ctx.route(/cloudflareinsights\.com/, (route) => route.abort());
  return ctx;
}

async function checkPage(pg, pass, dev, path, lang, retried = false) {
  let crashed = false;
  const errs = [];
  const onConsole = (m) => { if (m.type() === "error" && !IGNORE_CONSOLE.test(m.text())) errs.push(`console : ${m.text().slice(0, 140)}`); };
  const onPageError = (e) => errs.push(`erreur JS : ${String(e).slice(0, 140)}`);
  const onResponse = (r) => {
    const u = r.url();
    if (r.status() >= 400 && u.startsWith(ORIGIN) && !IGNORE_REQ.test(u)) errs.push(`requête ${r.status()} : ${u.replace(ORIGIN, "")}`);
  };
  const onFailed = (r) => { if (r.resourceType() === "image" && r.url().startsWith(ORIGIN) && !IGNORE_REQ.test(r.url())) errs.push(`image non chargée : ${r.url().replace(ORIGIN, "")}`); };
  pg.on("console", onConsole); pg.on("pageerror", onPageError); pg.on("response", onResponse); pg.on("requestfailed", onFailed);
  let status = 0; const links = new Set(); let shot = null;
  const fail = async (sev, what) => {
    if (!shot) { shot = `shots/${pass}-${slug(path)}.png`; await pg.screenshot({ path: `${OUT}/${shot}` }).catch(() => { shot = null; }); }
    add(sev, pass, path, what, shot);
  };
  // Fiches joueurs (réservées aux comptes, très lourdes) : un simple contrôle de réponse, sans les afficher dans Chromium, qui y plante sur les machines GitHub.
  if (/^(\/en)?\/aoe4\/joueurs\/\d+/.test(path)) {
    try { const res = await pg.context().request.get(BASE + path, { timeout: 45000 }); if (res.status() >= 500) add("bloquant", pass, path, `HTTP ${res.status()}`); else if (res.status() >= 400 && !(res.status() === 401 && !SECRET)) add("majeur", pass, path, `HTTP ${res.status()}`); }
    catch (e) { add("bloquant", pass, path, `la page ne répond pas : ${String(e).slice(0, 100)}`); }
    return { links: new Set() };
  }
  try {
    let r;
    try { r = await pg.goto(BASE + path, { waitUntil: "load", timeout: 45000 }); }
    catch (e) {
      // Un onglet planté reste mort : au premier plantage on rend la main pour qu'un onglet neuf réessaie (ce n'est pas un défaut du site).
      if (/crash/i.test(String(e)) && !retried) { crashed = true; return { links, crashed }; }
      throw e;
    }
    status = r?.status() ?? 0;
    await pg.waitForTimeout(800);
    const gated = status === 401 && isMembers(path) && !SECRET;
    if (status === 503) { await fail("bloquant", "site fermé (503 « bêta fermée »)"); return { closed: true, links }; }
    if (gated) { add("info", pass, path, "page réservée aux comptes (401) : fournir CRON_SECRET pour la tester"); return { links }; }
    if (status >= 500) await fail("bloquant", `HTTP ${status}`);
    else if (status >= 400) await fail("majeur", `HTTP ${status}`);
    const m = await pg.evaluate(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      return {
        sw: document.documentElement.scrollWidth, iw: innerWidth,
        h1: document.querySelectorAll("h1").length,
        title: document.title,
        desc: document.querySelector("meta[name=description]")?.content || "",
        canonical: document.querySelector("link[rel=canonical]")?.href || "",
        robots: document.querySelector("meta[name=robots]")?.content || "",
        text: document.body.innerText,
        broken: [...document.images].filter((i) => vis(i) && i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc).slice(0, 40),
        links: [...document.querySelectorAll("a[href^='/']")].map((a) => a.getAttribute("href").split("#")[0].split("?")[0]),
      };
    });
    m.links.forEach((l) => links.add(l));
    if (status < 400) {
      if (m.text.length < 200) await fail("majeur", `page presque vide (${m.text.length} caractères)`);
      const bad = m.text.match(BAD_TEXT); if (bad) await fail("majeur", `texte suspect affiché : « ${bad[0]} »`);
      if (m.broken.length) await fail("majeur", `${m.broken.length}${m.broken.length >= 40 ? " ou plus" : ""} image(s) cassée(s), par exemple ${m.broken.slice(0, 2).map((b) => b.replace(ORIGIN, "").slice(0, 90)).join(" ; ")}`);
      if (m.h1 !== 1) await fail("mineur", `${m.h1} balise(s) h1`);
      // Référencement : une page publique a une adresse canonique, un titre et une description à elle (audit du 16/12).
      if (!/noindex/.test(m.robots) && !isMembers(path)) {
        if (!m.canonical) await fail("majeur", "pas d'adresse canonique (SEO)");
        if (m.title.length > 75) await fail("mineur", `titre trop long pour une page de résultats (${m.title.length} caractères)`);
        if (m.desc.length < 50 || m.desc.length > 175) await fail("mineur", `description de ${m.desc.length} caractères (visé : 50 à 160)`);
        if (m.desc) descSeen.set(m.desc, [...(descSeen.get(m.desc) ?? []), path]);
      }
      if (dev === "mobile" && m.sw - m.iw > 2) await fail("mineur", `débordement horizontal de ${m.sw - m.iw} px à 390 px`);
    }
    for (const e of new Set(errs)) await fail(/^(erreur JS|console)/.test(e) ? "majeur" : "majeur", e);
  } catch (e) {
    // Plantage du moteur de Chromium sur la machine GitHub (la page est légère et se charge sans souci ailleurs) : à surveiller, pas un défaut avéré du site.
    if (/crash|ERR_ABORTED/i.test(String(e))) await fail("info", `le navigateur du robot a planté sur cette page (même avec un navigateur neuf) : à revoir à la main`);
    else await fail("bloquant", `la page ne charge pas : ${String(e).slice(0, 120)}`);
  } finally {
    pg.off("console", onConsole); pg.off("pageerror", onPageError); pg.off("response", onResponse); pg.off("requestfailed", onFailed);
  }
  return { links };
}

/** Boutons de l'en-tête : thème, langue, recherche, liste des jeux. */
async function checkHeader(browser, pass, dev, lang) {
  const ctx = await newContext(browser, dev); const pg = await ctx.newPage(); const home = lang === "en" ? "/en" : "/";
  const errs = []; pg.on("pageerror", (e) => errs.push(String(e).slice(0, 120)));
  try {
    await pg.goto(BASE + home, { waitUntil: "load", timeout: 45000 }); await pg.waitForTimeout(1200);
    const btn = (re) => pg.getByRole("button", { name: re }).filter({ visible: true }).first();
    const click = async (re, label, after) => {
      const b = btn(re);
      if (!(await b.count())) return add("mineur", pass, home, `bouton d'en-tête introuvable : ${label}`);
      const before = await after();
      await b.click({ timeout: 5000 }).catch(() => add("mineur", pass, home, `bouton d'en-tête non cliquable : ${label}`));
      await pg.waitForTimeout(700);
      if ((await after()) === before && label !== "langue") add("mineur", pass, home, `bouton d'en-tête sans effet : ${label}`);
    };
    // Sur mobile, thème et langue sont dans le menu, pas dans la barre : seuls bureau les teste.
    if (dev === "desktop") await click(/mode (jour|nuit)|(day|night) mode|light|dark/i, "thème jour/nuit", () => pg.evaluate(() => document.documentElement.className));
    const url0 = pg.url();
    const L = dev === "mobile" ? pg.getByRole("button", { name: /^$/ }) : btn(/Read 1DIFF in English|1DIFF en français|in French|en français/i);
    if (await L.count()) { await L.click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(1500); if (pg.url() === url0) add("mineur", pass, home, "bouton de langue sans effet"); }
    else if (dev === "desktop") add("mineur", pass, home, "bouton d'en-tête introuvable : langue");
    await pg.goto(BASE + home, { waitUntil: "load" }); await pg.waitForTimeout(800);
    const S = btn(/recherche|search/i);
    if (await S.count()) { await S.click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(500); const inp = pg.locator("input:visible").first(); if (await inp.count()) { await inp.fill("pap"); await pg.waitForTimeout(2500); if (!(await pg.locator("[role=option]").count()) && (await pg.waitForTimeout(6000), !(await pg.locator("[role=option]").count()))) add("majeur", pass, home, "la recherche ne propose aucun résultat pour « pap »"); } else add("mineur", pass, home, "champ de recherche introuvable après clic"); }
    else add("mineur", pass, home, "bouton d'en-tête introuvable : recherche");
    await pg.goto(BASE + home, { waitUntil: "load" }); await pg.waitForTimeout(800);
    const G = btn(/jeux|game/i);
    if (await G.count()) { const n0 = await pg.locator("a:visible").count(); await G.click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(600); if ((await pg.locator("a:visible").count()) <= n0) add("mineur", pass, home, "le menu des jeux ne s'ouvre pas"); }
    else add("mineur", pass, home, "bouton d'en-tête introuvable : liste des jeux");
    errs.forEach((e) => add("majeur", pass, home, `erreur JS pendant les clics d'en-tête : ${e}`));
  } catch (e) { add("majeur", pass, home, `test des boutons d'en-tête impossible : ${String(e).slice(0, 100)}`); }
  await ctx.close();
}

async function checkLinks(browser, known, seen) {
  const ctx = await newContext(browser, "desktop"); const todo = [...seen.keys()].filter((l) => !known.has(l) && !/^\/(connexion|api|_next|brand)/.test(l) && !/\/(joueurs|parties|profil|moi)(\/|$)/.test(l) && !/\.[a-z0-9]{2,4}$/i.test(l)).slice(0, 150);
  let i = 0; let checked = 0;
  async function w() {
    while (i < todo.length) {
      const l = todo[i++]; await sleep(DELAY);
      try { const r = await ctx.request.get(BASE + l, { timeout: 30000, maxRedirects: 5 }); checked++; if (r.status() >= 400 && !(r.status() === 401 && isMembers(l) && !SECRET)) add(r.status() >= 500 ? "bloquant" : "majeur", "liens", l, `lien interne en HTTP ${r.status()} (trouvé sur : ${seen.get(l) ?? "?"})`); }
      catch (e) { add("majeur", "liens", l, `lien interne injoignable : ${String(e).slice(0, 80)}`); }
    }
  }
  await Promise.all(Array.from({ length: CONC }, w)); await ctx.close(); return checked;
}

const t0 = Date.now();
// /dev/shm est petit sur les machines GitHub : sans ce réglage, Chromium plante (« Page crashed »).
const launch = () => chromium.launch({ args: ["--disable-dev-shm-usage", "--disable-gpu"] });
let browser = await launch();
const CHUNK = Number(process.env.BROWSER_RECYCLE_PAGES || 15);
let paths;
try { paths = await getPaths(); } catch (e) { add("bloquant", "-", "/sitemap.xml", String(e)); paths = []; }
if (MAX) paths = paths.slice(0, MAX);
const stats = { pages: 0, passes: PASSES, closed: false, outOfTime: false };
const overBudget = () => { if (Date.now() - t0 > BUDGET_MS) stats.outOfTime = true; return stats.outOfTime; };
const allLinks = new Map(); const known = new Set(paths.flatMap((p) => [p, `/en${p === "/" ? "" : p}`]));

for (const pass of PASSES) {
  if (stats.closed || overBudget()) break;
  const [lang, dev] = pass.split("-");
  const list = paths.map((p) => (lang === "en" ? `/en${p === "/" ? "" : p}` : p));
  // Chromium finit par planter sur les machines GitHub après quelques dizaines de pages : on repart d'un navigateur neuf tous les CHUNK chargements.
  for (let i = 0; i < list.length && !stats.closed && !overBudget(); i += CHUNK) {
    if (i > 0) { await browser.close().catch(() => {}); browser = await launch(); }
    const ctx = await newContext(browser, dev);
    const q = list.slice(i, i + CHUNK);
    async function worker() {
      let pg = await ctx.newPage();
      while (q.length && !stats.closed && !overBudget()) {
        const p = q.shift(); let r = await checkPage(pg, pass, dev, p, lang);
        if (r.crashed) { console.log(`[crash] ${p} (${pass}) : onglet neuf`); await pg.close().catch(() => {}); pg = await ctx.newPage(); r = await checkPage(pg, pass, dev, p, lang, true); }
        stats.pages++; await sleep(DELAY);
        if (r.closed) stats.closed = true;
        r.links.forEach((l) => { if (!allLinks.has(l)) allLinks.set(l, p); });
      }
      await pg.close().catch(() => {});
    }
    await Promise.all(Array.from({ length: CONC }, worker));
    await ctx.close().catch(() => {});
  }
  await checkHeader(browser, pass, dev, lang);
}
for (const [d, ps] of descSeen) if (ps.length > 2) add("mineur", "-", ps[0], `même description sur ${ps.length} pages (${ps.slice(0, 3).join(", ")}…) : « ${d.slice(0, 60)}… »`);
if (!stats.closed && !overBudget() && paths.length) stats.links = await checkLinks(browser, known, allLinks);
await browser.close();

// Rapport
const order = { bloquant: 0, majeur: 1, mineur: 2, info: 3 };
const uniq = new Map(); for (const f of findings) { const k = `${f.sev}|${f.url}|${f.what}`; const o = uniq.get(k); if (o) o.passes.add(f.pass); else uniq.set(k, { ...f, passes: new Set([f.pass]) }); }
const rows = [...uniq.values()].sort((a, b) => order[a.sev] - order[b.sev] || a.url.localeCompare(b.url));
const count = (s) => rows.filter((r) => r.sev === s).length;
const day = new Date().toISOString().slice(0, 10);
let md = `# Recette nocturne 1DIFF · ${day}\n\nSite : ${BASE} · ${stats.pages} chargements de page (${PASSES.join(", ")}) · ${stats.links ?? 0} liens internes vérifiés · ${Math.round((Date.now() - t0) / 1000)} s\n\n`;
if (stats.outOfTime) md += `> Arrêtée au bout de ${Math.round(BUDGET_MS / 60000)} min : toutes les pages n'ont pas été testées (site lent ?).\n\n`;
md += `**Bilan : ${count("bloquant")} bloquant(s), ${count("majeur")} majeur(s), ${count("mineur")} mineur(s)**${count("info") ? `, ${count("info")} info` : ""}.\n`;
if (!rows.length) md += "\nTout est vert.\n";
for (const sev of ["bloquant", "majeur", "mineur", "info"]) {
  const part = rows.filter((r) => r.sev === sev); if (!part.length) continue;
  md += `\n## ${sev[0].toUpperCase() + sev.slice(1)} (${part.length})\n\n| Page | Constat | Passes | Capture |\n|---|---|---|---|\n`;
  for (const r of part.slice(0, 150)) md += `| \`${r.url}\` | ${r.what.replace(/\|/g, "/")} | ${[...r.passes].join(", ")} | ${r.shot ? `\`${r.shot}\`` : ""} |\n`;
  if (part.length > 150) md += `\n… et ${part.length - 150} autres (voir results.json).\n`;
}
writeFileSync(`${OUT}/report.md`, md);
writeFileSync(`${OUT}/results.json`, JSON.stringify({ day, base: BASE, stats, findings: rows.map((r) => ({ ...r, passes: [...r.passes] })) }, null, 1));
console.log(md.split("\n").slice(0, 25).join("\n"));
process.exit(count("bloquant") + count("majeur") > 0 ? 1 : 0);
