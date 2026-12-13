// Builds src/games/hots/data/savoir.json from the video synthesis (knowledge/synthese/hots.md on branch savoir-videos)
// and its raw lots (video id -> channel):  node scripts/hots-savoir.mjs <hots.md> <raw dir with lot-*.json>
// Lines the synthesis marks as unsure or contradictory (with their sub-lines) stay off the site.
// English of the tips of the day: scripts/hots-tips-en.json (French text -> English), to complete for every new tip.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [mdPath, rawDir] = process.argv.slice(2);
if (!mdPath || !rawDir) throw new Error("usage: node scripts/hots-savoir.mjs <hots.md> <raw dir>");
const heroes = JSON.parse(readFileSync("src/games/hots/data/heroes.json", "utf8"));
const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const ALIAS = { sergentmarteau: "Sgt. Hammer", vikingsperdus: "The Lost Vikings", butcher: "The Butcher", lucio: "Lúcio", cain: "Deckard" };
const bySlug = new Map(heroes.map((h) => [fold(h.name), h.slug]));
for (const [k, v] of Object.entries(ALIAS)) bySlug.set(k, heroes.find((h) => h.name === v).slug);
const heroOf = (name) => bySlug.get(fold(name.replace(/\(.*$/, "")));

const MAPS = { "alterac pass": "alterac-pass", "battlefield of eternity": "battlefield-of-eternity", "blackhearts bay": "blackhearts-bay", "braxis holdout": "braxis-holdout", "cursed hollow": "cursed-hollow", "dragon shire": "dragon-shire", "garden of terror": "garden-of-terror", "hanamura temple": "hanamura-temple", "infernal shrines": "infernal-shrines", "sky temple": "sky-temple", "tomb of the spider queen": "tomb-of-the-spider-queen", "towers of doom": "towers-of-doom", "volskaya foundry": "volskaya-foundry", "warhead junction": "warhead-junction" };
const mapOf = (name) => MAPS[name.replace(/\(.*$/, "").toLowerCase().replace(/[^a-z ]/g, "").trim()];

/** "text [id1] ... [id2]" -> { t, v }: every video id in the line, removed from the text. */
function line(raw) {
  const v = [...raw.matchAll(/\[([\w-]{11})\]/g)].map((m) => m[1]);
  const t = raw.replace(/\*\*/g, "").replace(/\s*\[[\w-]{11}\]/g, "").replace(/\s+([,.])/g, "$1").trim();
  return { t, v: [...new Set(v)] };
}

const UNSURE = /incertain|douteux|non confirm|vérifier|contradiction/i;
const TIPS_EN = JSON.parse(readFileSync("scripts/hots-tips-en.json", "utf8"));
const md = readFileSync(mdPath, "utf8").split("\n");
let skipSubs = false;
const out = { heroes: {}, maps: {}, tips: [], videos: {} };
let section = "";
let cur = null;
for (const l of md) {
  if (l.startsWith("## ")) { section = l.slice(3).trim(); cur = null; continue; }
  if (l.startsWith("### ")) {
    const name = l.slice(4).trim();
    cur = null;
    if (section.startsWith("1.")) {
      const slug = heroOf(name);
      if (slug) {
        const note = name.match(/\((.*)\)/)?.[1] ?? null;
        cur = out.heroes[slug] = { note, lines: [], counters: [] };
      }
    } else if (section.startsWith("4.")) {
      const id = mapOf(name);
      if (id) cur = out.maps[id] = { lines: [] };
    }
    continue;
  }
  const bullet = l.match(/^(\s*)- (.+)/);
  if (bullet) {
    if (bullet[1].length === 0) skipSubs = UNSURE.test(bullet[2]);
    if (skipSubs || UNSURE.test(bullet[2])) continue;
  }
  if (bullet && cur) cur.lines.push({ ...line(bullet[2]), sub: bullet[1].length > 0 });
  else if (bullet && section.startsWith("5.")) out.tips.push(line(bullet[2]));
  else if (section.startsWith("2.") && l.startsWith("| ") && !l.startsWith("| Cible") && !l.startsWith("|---")) {
    const [, who, how, src] = l.split("|").map((c) => c.trim());
    if (UNSURE.test(how)) continue;
    const entry = line(`${how} ${(src.match(/\[[\w-]{11}\]/g) ?? []).join(" ")}`);
    const slugs = new Set(who.split(/,|\bet\b/).map(heroOf).filter(Boolean));
    for (const s of slugs) (out.heroes[s] ??= { note: null, lines: [], counters: [] }).counters.push(entry);
  }
}
for (const f of readdirSync(rawDir).filter((x) => x.endsWith(".json"))) {
  for (const e of JSON.parse(readFileSync(join(rawDir, f), "utf8"))) out.videos[e.video] = e.channel;
}
out.tips = out.tips.map((x) => ({ ...x, en: TIPS_EN[x.t] }));
const noEn = out.tips.filter((x) => !x.en);
if (noEn.length) throw new Error(`English missing in scripts/hots-tips-en.json for: ${noEn.map((x) => x.t).join(" | ")}`);
const ids = new Set([...Object.values(out.heroes).flatMap((h) => [...h.lines, ...h.counters]), ...Object.values(out.maps).flatMap((m) => m.lines), ...out.tips].flatMap((x) => x.v));
out.videos = Object.fromEntries([...ids].map((i) => [i, out.videos[i] ?? null]));
writeFileSync("src/games/hots/data/savoir.json", JSON.stringify(out));
console.log(Object.keys(out.heroes).length, "heroes,", Object.keys(out.maps).length, "maps,", out.tips.length, "tips,", ids.size, "videos,", [...ids].filter((i) => !out.videos[i]).length, "without channel");
