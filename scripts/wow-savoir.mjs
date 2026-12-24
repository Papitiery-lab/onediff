// Builds src/games/wow/data/savoir/*.json from the video lots (knowledge/raw/wow/lot-*.json on the savoir-videos branch):
//   node scripts/wow-savoir.mjs <dir holding lot-*.json>
// One file per version and class ("retail-rogue.json", "forever-general.json"…), so a class page loads only its own tips.
// Creators' names are NOT kept (Martin's choice, as on AoE IV): only the video id, to link the source.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
// Optional 2nd directory: the Retail Mythique+ lots (knowledge/raw/wowmp). Their PTR 12.2 tips are not shown: they go to pending-retail.json (see PENDING_RELEASE in savoir.ts).
const extraDirs = process.argv.slice(3);
if (!dir) throw new Error("usage: node scripts/wow-savoir.mjs <dir>");
const out = "src/games/wow/data/savoir";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9+]+/g, " ");
// Order matters: "chasseur de demons" before "chasseur".
const CLASSES = [
  ["Death Knight", ["chevalier de la mort", "death knight", "dk"]],
  ["Demon Hunter", ["chasseur de demons", "demon hunter", "dh"]],
  ["Druid", ["druide", "druid"]],
  ["Evoker", ["evocateur", "evoker"]],
  ["Hunter", ["chasseur", "hunter"]],
  ["Mage", ["mage"]],
  ["Monk", ["moine", "monk"]],
  ["Paladin", ["paladin"]],
  ["Priest", ["pretre", "priest"]],
  ["Rogue", ["voleur", "rogue"]],
  ["Shaman", ["chaman", "shaman"]],
  ["Warlock", ["demoniste", "warlock"]],
  ["Warrior", ["guerrier", "warrior"]],
];
const SPECS = {
  "Death Knight": { Blood: ["sang", "blood"], Frost: ["givre", "frost"], Unholy: ["impie", "unholy"] },
  "Demon Hunter": { Havoc: ["havoc", "dévastation"], Vengeance: ["vengeance"], Devourer: ["devourer", "devoreur"] },
  Druid: { Balance: ["equilibre", "balance"], Feral: ["farouche", "feral"], Guardian: ["gardien", "guardian"], Restoration: ["restauration", "restoration"] },
  Evoker: { Devastation: ["devastation"], Preservation: ["preservation"], Augmentation: ["augmentation"] },
  Hunter: { "Beast Mastery": ["maitrise des betes", "beast mastery", "bm"], Marksmanship: ["precision", "marksmanship"], Survival: ["survie", "survival"] },
  Mage: { Arcane: ["arcane"], Fire: ["feu", "fire"], Frost: ["givre", "frost"] },
  Monk: { Brewmaster: ["maitre brasseur", "brewmaster", "brasseur"], Windwalker: ["marche vent", "windwalker"], Mistweaver: ["tisse brume", "mistweaver"] },
  Paladin: { Holy: ["sacre", "holy"], Protection: ["protection"], Retribution: ["vindicte", "retribution"] },
  Priest: { Discipline: ["discipline"], Holy: ["sacre", "holy"], Shadow: ["ombre", "shadow"] },
  Rogue: { Assassination: ["assassinat", "assassination"], Outlaw: ["hors la loi", "outlaw"], Subtlety: ["finesse", "subtlety"] },
  Shaman: { Elemental: ["elementaire", "elemental"], Enhancement: ["amelioration", "enhancement"], Restoration: ["restauration", "restoration"] },
  Warlock: { Affliction: ["affliction"], Demonology: ["demonologie", "demonology"], Destruction: ["destruction"] },
  Warrior: { Arms: ["armes", "arms"], Fury: ["fureur", "fury"], Protection: ["protection"] },
};
const UNIQUE_SPEC = [
  [["tisse brume", "mistweaver", "marche vent", "windwalker", "maitre brasseur", "brewmaster"], "Monk"],
  [["devoreur", "devourer", "havoc"], "Demon Hunter"],
  [["augmentation", "preservation", "evocateur"], "Evoker"],
  [["hors la loi", "outlaw", "assassinat", "assassination", "subtlety"], "Rogue"],
  [["vindicte", "retribution"], "Paladin"],
  [["impie", "unholy"], "Death Knight"],
  [["elementaire", "elemental", "amelioration", "enhancement"], "Shaman"],
  [["demonologie", "demonology", "affliction"], "Warlock"],
  [["maitrise des betes", "beast mastery", "marksmanship"], "Hunter"],
  [["farouche", "feral", "guardian"], "Druid"],
  [["fureur", "fury"], "Warrior"],
];
// Topics the Forever pages group by (tags and titles of the source entries).
const TOPICS = [
  ["leveling", /leveling|niveau|monter|quete|quête/i],
  ["pvp", /pvp|jcj|battleground|honor|honneur|arene|arène/i],
  ["raid", /raid|boss/i],
  ["dungeon", /donjon|dungeon/i],
  ["economy", /\bor\b|gold|metier|métier|profession|monture|farm|enchant|craft/i],
];
// Gear (Forever only): tips about equipment, stats, enchants, weapons and trinkets, but not the profession/gold tips ("Forge (Forever) : …").
const GEAR = /équipement|equipement|statistique|\bstats?\b|enchantement|gemme|\barme\b|\barmes\b|baguette|bijou|armure|toucher|renfort|gear/i;
const MONEY_PREFIX = /^(Or|Forge|Couture|Enchantement|Pêche|Dépeçage|Travail du cuir|Herboristerie|Métiers|Alchimie|Ingénierie|Cuisine|Secourisme|Minage) \(Forever\)/;
const slug = (s) => s.toLowerCase().replace(/\s+/g, "-");
const has = (text, kw) => new RegExp(`(^| )${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`).test(text);
const first = (text, kws) => Math.min(...kws.map((k) => (has(text, k) ? text.search(new RegExp(`(^| )${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`)) : Infinity)));

/** The video's reserve about the difficulty cuts of 16 December 2026: 1 = seen before them (numbers may have changed), 2 = seen after them. */
function patchNote(context, e) {
  const c = fold(context ?? "");
  // Retail: Midnight season 2 is the current one (Raider.io, 23/12/2026); tips of patch 12.1 are flagged, season 1 ones are dropped (see OUTDATED).
  if (!/forever/.test(c)) return /(^| )12 1(?! \d)( |$)/.test(fold(`${e.title} ${e.fr}`)) ? { p: 3 } : {};
  if (/(avant|vu avant)( les| la)? (baisses?|nerfs?)/.test(c)) return { p: 1 };
  if (/apres les (baisses|nerfs)|baisses? du 16|nerfs? du 16/.test(c)) return { p: 2 };
  return {};
}

// English titles and steps (the lots only carry them in French): en/lot-NNN.json = { "<index in the lot>": { t, s? } }.
const enOf = (f, i) => { try { return JSON.parse(readFileSync(join(dir, "en", f), "utf8"))[String(i)]; } catch { return undefined; } };
// Tips written for a season that is over (Midnight season 1 ended on 19/08/2026): not shown any more.
const OUTDATED = new Set(["OHKZWw5EbhI|Chaman Restauration : talents Mythique+ de la saison 1"]);

const enOfMp = (d, f, i) => { try { return JSON.parse(readFileSync(join(d, "en", f), "utf8"))[String(i)]; } catch { return undefined; } };
// Held back on purpose (uncertain details flagged by the verification): Silvershard secondary carts (water/lava side) and the end of the Devourer combo.
const HELD = new Set(["1DR8uAt_btM|Silvershard Mines : départ des chariots secondaires", "QqpjrRTcDQ0|Chasseur de démons Dévoreur (PvP S2) : combo de Métamorphose"]);
const all = [
  ...readdirSync(dir).filter((f) => /^lot-.*\.json$/.test(f)).sort().flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).map((e, i) => ({ ...e, _en: enOf(f, i) }))),
  ...extraDirs.flatMap((d) => readdirSync(d).filter((f) => /^lot-.*\.json$/.test(f)).sort().flatMap((f) => JSON.parse(readFileSync(join(d, f), "utf8")).map((e, i) => ({ ...e, _mp: f, _dir: d, _en: enOfMp(d, f, i) })))),
];
// Mythique+ season 2 dungeons (Raider.io slugs): a tip whose title starts with one is about the dungeon, not a class.
const DUNGEONS = { "altar of fangs": "altar-of-fangs", "den of nalorakk": "den-of-nalorakk", "kings rest": "kings-rest", "king s rest": "kings-rest", "murder row": "murder-row", "ruby life pools": "ruby-life-pools", "temple of sethraliss": "temple-of-sethraliss", "the blinding vale": "the-blinding-vale", "voidscar arena": "voidscar-arena" };
// Date of each video (from the creators' opinion files): shown on Forever tips that carry numbers or depend on a patch.
const dateOf = new Map();
for (const d of [dir, ...extraDirs]) for (const f of readdirSync(d).filter((x) => /^avis-.*\.json$/.test(x))) for (const a of JSON.parse(readFileSync(join(d, f), "utf8"))) if (a.video && /^\d{4}-\d\d-\d\d$/.test(a.date ?? "")) dateOf.set(a.video, a.date);
const pending = [];
const buckets = new Map();
const stats = { total: all.length, dropped: 0, byVersion: {} };
const seen = new Set();
for (const e of all) {
  if (e.verif === "douteux" || !e.fr || !e.video || OUTDATED.has(`${e.video}|${e.title}`) || HELD.has(`${e.video}|${e.title}`)) { stats.dropped++; continue; }
  const key = `${e.video}|${e.title}`;
  if (seen.has(key)) { stats.dropped++; continue; }
  seen.add(key);
  const ctx = fold([e.context, e.title, ...(e.tags ?? [])].join(" "));
  const version = /forever/.test(ctx) ? "forever" : "retail";
  // The class named first in the context wins ("Guerrier et Chaman…" is a Warrior tip).
  const hit = CLASSES.map(([c, kws]) => [c, first(fold(e.context), kws)]).filter(([, p]) => p !== Infinity).sort((a, b) => a[1] - b[1])[0]
    ?? CLASSES.map(([c, kws]) => [c, first(ctx, kws)]).filter(([, p]) => p !== Infinity).sort((a, b) => a[1] - b[1])[0];
  // No class named: some specializations are unique to one class ("Tisse-brume", "Dévoreur"…).
  const cls0 = hit?.[0] ?? UNIQUE_SPEC.find(([kws]) => kws.some((k) => has(ctx, k)))?.[1] ?? null;
  const dungeonTip = e._mp && (DUNGEONS[fold(e.title.split(" (")[0].split(" : ")[0]).trim()] ?? null);
  const cls = dungeonTip ? null : cls0;
  let spec = null;
  if (cls) {
    const sp = Object.entries(SPECS[cls]).map(([s, kws]) => [s, first(fold(e.context), kws)]).filter(([, p]) => p !== Infinity).sort((a, b) => a[1] - b[1]);
    const sp2 = sp.length ? sp : Object.entries(SPECS[cls]).map(([s, kws]) => [s, first(ctx, kws)]).filter(([, p]) => p !== Infinity).sort((a, b) => a[1] - b[1]);
    spec = sp2[0]?.[0] ?? null;
  }
  const dg = DUNGEONS[fold(e.title.split(" (")[0].split(" : ")[0]).trim()] ?? null;
  const row = {
    v: e.video,
    k: e.kind,
    t: e.title,
    ...(e.steps?.length ? { s: e.steps } : {}),
    ...(e._en?.t ? { te: e._en.t } : {}),
    ...(e._en?.s?.length ? { se: e._en.s } : {}),
    f: e.fr,
    e: e.en,
    ...(spec ? { sp: spec } : {}),
    ...(dungeonTip ? { dg: dungeonTip } : {}),
    g: [...TOPICS.filter(([, re]) => re.test([e.title, ...(e.tags ?? [])].join(" "))).map(([id]) => id), ...(version === "forever" && GEAR.test(`${e.title} ${(e.tags ?? []).join(" ")}`) && !MONEY_PREFIX.test(e.title) ? ["gear"] : [])],
    l: e.level ?? "mid",
    ...(version === "forever" && dateOf.has(e.video) ? { d: dateOf.get(e.video) } : {}),
    ...(/ptr/i.test(e.context) ? { ptr: 1 } : {}),
    ...(/partiel|incertain/i.test(`${e.context} ${e.fr}`) ? { u: 1 } : {}),
    ...patchNote(e.context, e),
  };
  // Not in the game yet (PTR 12.2, test of season 3): kept apart, shown only when PENDING_RELEASE is turned on.
  if (e._mp && ((e.tags ?? []).includes("ptr-12-2") || /PTR 12\.2/i.test(`${e.context} ${e.title}`) || (e._dir.endsWith("wowmp") && e._mp === "lot-003.json"))) { pending.push({ ...row, c: cls }); continue; }
  const file = `${version}-${cls ? slug(cls) : "general"}`;
  if (!buckets.has(file)) buckets.set(file, []);
  buckets.get(file).push(row);
  stats.byVersion[file] = (stats.byVersion[file] ?? 0) + 1;
}
// Order inside a class: builds, plans, counters, reflexes, tips.
const ORDER = { build: 0, plan: 1, counter: 2, reflex: 3, tip: 4 };
const index = {};
for (const [file, rows] of buckets) {
  rows.sort((a, b) => (a.sp ?? "").localeCompare(b.sp ?? "") || ORDER[a.k] - ORDER[b.k]);
  writeFileSync(join(out, `${file}.json`), JSON.stringify(rows));
  const bySpec = {};
  for (const r of rows) bySpec[r.sp ?? "_"] = (bySpec[r.sp ?? "_"] ?? 0) + 1;
  const enRows = rows.filter((r) => r.te && (r.s?.length ?? 0) === (r.se?.length ?? 0));
  const bySpecEn = {};
  for (const r of enRows) bySpecEn[r.sp ?? "_"] = (bySpecEn[r.sp ?? "_"] ?? 0) + 1;
  index[file] = { n: rows.length, specs: bySpec, en: { n: enRows.length, specs: bySpecEn } };
}
writeFileSync(join(out, "index.json"), JSON.stringify(index));
writeFileSync(join(out, "pending-retail.json"), JSON.stringify(pending));
console.log(JSON.stringify(stats, null, 1));
