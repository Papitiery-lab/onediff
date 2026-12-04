// Builds src/games/aoe4/data/names.json: every AoE IV unit, building, technology and
// upgrade with its English and official French name (data.aoe4world, from the game files),
// plus aliases learnt from real games for buildOrder icon keys that differ from the data ids.
//
// Usage: node scripts/aoe4-names.mjs [folder of aoe4world game summaries]
// Summaries come from https://aoe4world.com/players/{id}/games/{gameId}/summary?camelize=true
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = "https://data.aoe4world.com";
const UA = { "User-Agent": "ReplayLab (github.com/Papitiery-lab/replay-lab)" };
const KINDS = { units: "unit", buildings: "building", technologies: "technology", upgrades: "upgrade" };

const get = async (path) => {
  const res = await fetch(`${BASE}/${path}`, { headers: UA });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
};

// Same rule as itemKey() in src/games/aoe4/analysis/game.ts.
const CIV_SUFFIX = /_(ab|ay|by|ch|de|en|fr|gol|hl|hr|ja|je|jin|kt|ma|mac|mo|od|ot|ru|sco|sen|tug|vik|zx)$/;
const itemKey = (icon) =>
  (icon.split("/").pop() ?? icon).replace(/^age\d_/, "").replace(/_grassland/, "").replace(/_\d+$/, "").replace(CIV_SUFFIX, "");
const toKey = (id) => id.replace(/-/g, "_");
/** Icon name without the civilization suffix and grassland variant, numbers kept: "wood_gather_1". */
const iconName = (icon) => (icon.split("/").pop() ?? icon).replace(/_grassland/, "").replace(CIV_SUFFIX, "");

const fr = await get("locales/fr.json");
const entries = {};
const byPbgid = new Map();
for (const [file, kind] of Object.entries(KINDS)) {
  entries[kind] = {};
  for (const item of (await get(`${file}/all-unified.json`)).data) {
    const key = toKey(item.id);
    entries[kind][key] = { id: item.id, en: item.name, fr: fr[file]?.[item.id]?.name ?? null };
    for (const v of item.variations) byPbgid.set(v.pbgid, `${kind}:${key}`);
  }
}

// Learn aliases from games: an icon key with no data entry, matched through its pbgid.
// itemKey() drops numbers ("wood_gather_1" and "wood_gather_2" are two technologies), so
// aliases are kept per icon name, and per key only when every icon name of that key agrees.
const known = new Set(Object.entries(entries).flatMap(([kind, e]) => Object.keys(e).map((k) => `${kind}:${k}`)));
const anyKind = (key) => Object.keys(entries).some((kind) => known.has(`${kind}:${key}`));
const count = (obj, ...path) => {
  const last = path.pop();
  let o = obj;
  for (const k of path) o = o[k] ??= {};
  o[last] = (o[last] ?? 0) + 1;
};
const byIcon = {}; // icon name → civ → target → count
const iconsOfKey = {}; // key → Set of icon names
const unresolved = new Set();
const dir = process.argv[2];
for (const f of dir ? readdirSync(dir) : []) {
  let summary;
  try {
    summary = JSON.parse(readFileSync(join(dir, f), "utf8"));
  } catch {
    continue;
  }
  for (const p of summary.players ?? []) {
    for (const b of p.buildOrder ?? []) {
      if (b.type === "Animal" || b.type === "Age") continue;
      const key = itemKey(b.icon);
      if (anyKind(key)) continue;
      const icon = iconName(b.icon);
      const target = byPbgid.get(b.pbgid);
      if (!target) {
        unresolved.add(key);
        continue;
      }
      count(byIcon, icon, p.civilization, target);
      (iconsOfKey[key] ??= new Set()).add(icon);
    }
  }
}

const best = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
const aliases = {}; // key → target, all civilizations
const civAliases = {}; // civ → key → target
const iconAliases = {}; // icon name → target, when the key alone is ambiguous
for (const [key, icons] of Object.entries(iconsOfKey)) {
  unresolved.delete(key);
  const perCiv = {};
  for (const icon of icons) for (const [civ, counts] of Object.entries(byIcon[icon])) (perCiv[civ] ??= new Set()).add(best(counts));
  const all = new Set(Object.values(perCiv).flatMap((t) => [...t]));
  // A numbered icon ("wood_gather_1") says nothing about its siblings ("wood_gather_2").
  const numbered = [...icons].some((icon) => icon !== key && /_\d+$/.test(icon));
  if (all.size === 1 && !numbered) aliases[key] = [...all][0];
  else if (!numbered && Object.values(perCiv).every((t) => t.size === 1)) {
    for (const [civ, t] of Object.entries(perCiv)) (civAliases[civ] ??= {})[key] = [...t][0];
  } else {
    for (const icon of icons) {
      const targets = new Set(Object.values(byIcon[icon]).map(best));
      if (targets.size === 1) iconAliases[icon] = [...targets][0];
    }
  }
}

const out = { source: "https://data.aoe4world.com", entries, aliases, civAliases, iconAliases, unresolved: [...unresolved].sort() };
writeFileSync(new URL("../src/games/aoe4/data/names.json", import.meta.url), JSON.stringify(out));
console.log(
  Object.fromEntries(Object.entries(entries).map(([k, e]) => [k, Object.keys(e).length])),
  `aliases ${Object.keys(aliases).length}, per civ ${Object.values(civAliases).reduce((s, a) => s + Object.keys(a).length, 0)}, per icon ${Object.keys(iconAliases).length}, unresolved ${unresolved.size}`,
);
