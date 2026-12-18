#!/usr/bin/env node
// Mise à jour hebdomadaire des vidéos AoE IV (gratuit, sur le PC de Martin, sans clé API).
//   node scripts/hebdo-videos.mjs [--days 8] [--dry]
// 1. liste les vidéos récentes des chaînes suivies (yt-dlp, sans cookies) ;
// 2. écarte ce qui est déjà en base (lots, transcripts), les shorts, les matchs commentés et le hors-sujet ;
// 3. enregistre les sous-titres dans transcripts/aoe4/ (scripts/video-tips.mjs --subs-only) ;
// 4. écrit la liste des nouveautés dans knowledge/hebdo/<date>.txt : c'est elle que lit la tâche Claude du dimanche.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : (process.argv[i + 1]?.startsWith("--") || process.argv[i + 1] === undefined ? true : process.argv[i + 1]); };
const days = Number(arg("days", 8));
const dry = arg("dry", false) === true;
const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10).replaceAll("-", "");

// url de la chaîne, nom court (préfixe des fichiers), langue des sous-titres, garder les matchs commentés ?
const CHANNELS = [
  { url: "https://www.youtube.com/@jeandogaming/videos", name: "jeando-gaming", lang: "fr" },
  { url: "https://www.youtube.com/@jeandogaming/streams", name: "jeando-gaming", lang: "fr", only: /2 ?jours ?1 ?civ/i },
  { url: "https://www.youtube.com/@JeandoTutos/videos", name: "jeando-tutos", lang: "fr" },
  { url: "https://www.youtube.com/@VortiX93/videos", name: "vortix", lang: "es" },
  { url: "https://www.youtube.com/@BeastyqtSC2/videos", name: "beastyqt", lang: "en" },
  { url: "https://www.youtube.com/@BeastyqtGaming/videos", name: "beastyqt", lang: "en" },
  { url: "https://www.youtube.com/@Corvinus1/videos", name: "corvinus1", lang: "en" },
  { url: "https://www.youtube.com/@ves_aoe/videos", name: "ves-aoe", lang: "en", keepCasts: true },
  { url: "https://www.youtube.com/channel/UCyzgM7IMV8AXN8suRSyNhiQ/videos", name: "valdy", lang: "en" },
  { url: "https://www.youtube.com/channel/UCedKVOBMLTi7-aKaIUa5Myw/videos", name: "cabane-de-ruon", lang: "fr" },
];
const offTopic = /dofus|dawn of war|warcraft|starcraft|stormgate|\bwow\b|pok[eé]mon|league of legends|mythology|age of empires (2|ii)\b|aoe ?2\b|mechabellum|riftbreaker|battle aces|elden ring|dark souls|space marine|dow ?4|\bdow\b|necron|\borks?\b|sniper|collabs?\b|is dying|king of the hill|tournament/i;
const cast = /\bcast\b|top ?\d+|egc|jmt|finale|grand final|semi|quarter|\bvs\b|tournoi|tourney|cup\b|masters|bo ?[135]\b/i;

// Déjà en base : vidéos des lots, fichiers de sous-titres déjà présents, vidéos déjà vues par une semaine précédente.
const seen = new Set();
const rawDir = join(root, "knowledge/raw/aoe4");
if (existsSync(rawDir)) for (const f of readdirSync(rawDir)) if (f.endsWith(".json")) for (const e of JSON.parse(readFileSync(join(rawDir, f), "utf8"))) seen.add(e.video);
const trDir = join(root, "transcripts/aoe4");
mkdirSync(trDir, { recursive: true });
for (const f of readdirSync(trDir)) { const m = f.match(/__(.+)\.txt$/); if (m) seen.add(m[1]); }
const hebdoDir = join(root, "knowledge/hebdo");
mkdirSync(hebdoDir, { recursive: true });
const memo = join(hebdoDir, "vues.txt");
if (existsSync(memo)) for (const l of readFileSync(memo, "utf8").split("\n")) if (l.trim()) seen.add(l.trim());

const found = new Map();
for (const c of CHANNELS) {
  let out = "";
  try {
    out = execFileSync("yt-dlp", ["--flat-playlist", "--playlist-end", "40", "--extractor-args", "youtubetab:approximate_date", "--print", "%(id)s\t%(upload_date)s\t%(duration)s\t%(title)s", c.url], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 24 });
  } catch (e) { console.log(`✗ ${c.url} : ${String(e.message).split("\n")[0]}`); continue; }
  for (const l of out.split("\n").filter(Boolean)) {
    const [id, date, dur, ...t] = l.split("\t");
    const title = t.join(" ");
    if (seen.has(id) || found.has(id)) continue;
    if (date !== "NA" && date < since) continue; // date approximative : « NA » = on garde, filtré plus bas par les vues
    if (Number(dur) && Number(dur) < 300) continue; // shorts
    if (offTopic.test(title)) continue;
    if (c.only && !c.only.test(title)) continue;
    if (!c.keepCasts && !c.only && cast.test(title)) continue;
    if (/bient.{1,2}t le !?2jours/i.test(title)) continue;
    found.set(id, { id, date, title, c });
  }
}
// Priorité de Martin (18/12/2026) : Jeanne d'Arc. Recherche YouTube en plus des chaînes suivies.
const jeanne = /jeanne|joan of arc|d.arc/i;
for (const q of ["jeanne+d%27arc+age+of+empires+4", "joan+of+arc+aoe4+guide", "jeanne+d%27arc+aoe4+build+order"]) {
  let out = "";
  try {
    out = execFileSync("yt-dlp", ["--flat-playlist", "--playlist-end", "40", "--extractor-args", "youtubetab:approximate_date", "--print", "%(id)s\t%(upload_date)s\t%(duration)s\t%(title)s", `https://www.youtube.com/results?search_query=${q}&sp=CAI%253D`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 24 });
  } catch { continue; }
  for (const l of out.split("\n").filter(Boolean)) {
    const [id, date, dur, ...t] = l.split("\t");
    const title = t.join(" ");
    if (seen.has(id) || found.has(id) || !jeanne.test(title) || date === "NA" || date < since || Number(dur) < 300 || offTopic.test(title)) continue;
    found.set(id, { id, date, title, c: { name: "jeanne-recherche", lang: /jeanne d/i.test(title) && /[éèà]|comment|avec/i.test(title) ? "fr" : "en" } });
  }
}
console.log(`${found.size} nouvelle(s) vidéo(s) depuis le ${since}`);
for (const v of found.values()) console.log(`- ${v.id} ${v.date} ${v.c.name} : ${v.title.slice(0, 80)}`);
if (dry || !found.size) process.exit(0);

// Sous-titres, une chaîne/langue à la fois.
const groups = new Map();
// Jeanne d'Arc d'abord (téléchargée et listée en tête).
const ordered = [...found.values()].sort((a, b) => /jeanne|joan|d.arc/i.test(b.title) - /jeanne|joan|d.arc/i.test(a.title));
for (const v of ordered) { const k = `${v.c.lang}:${v.c.name}`; groups.set(k, [...(groups.get(k) ?? []), v.id]); }
const ok = [];
for (const [k, ids] of groups) {
  const [lang, name] = k.split(":");
  try {
    execFileSync("node", [join(root, "scripts/video-tips.mjs"), "--game", "aoe4", "--subs-only", "--ids", ids.map((i) => `${i}:${lang}:${name}`).join(","), "--limit", "60"], { stdio: "ignore", timeout: 25 * 60e3 });
  } catch { /* on contrôle les fichiers ci-dessous */ }
}
const files = readdirSync(trDir);
const lines = [];
for (const v of ordered) {
  const f = files.find((x) => x.endsWith(`__${v.id}.txt`));
  if (f) { ok.push(v.id); lines.push(`${f}\t${v.c.name}\t${v.date}\t${v.title}`); }
}
const stamp = new Date().toISOString().slice(0, 10);
const listFile = join(hebdoDir, `${stamp}.txt`);
const before = existsSync(listFile) ? readFileSync(listFile, "utf8").split("\n").filter(Boolean) : [];
writeFileSync(listFile, [...new Set([...before, ...lines])].join("\n") + "\n");
// Les vidéos sans sous-titres (live en cours, trop récentes) ne sont pas notées comme vues : on réessaie la semaine suivante.
writeFileSync(memo, [...(existsSync(memo) ? readFileSync(memo, "utf8").split("\n").filter(Boolean) : []), ...ok].join("\n") + "\n");
console.log(`${ok.length}/${found.size} sous-titres enregistrés, liste : knowledge/hebdo/${stamp}.txt`);
