// Builds classes.json and passives.json, and completes items.json (src/games/dofus/data), without DofusDB:
// - the classes from the raw game files dofusdude publishes with each version (github.com/dofusdude/dofus3-main, breeds.json, fr.json, en.json);
// - what the API leaves out about an item: whether a player can get it, and how a weapon aims (items.json, item_types.json, recipes.json);
// - the passives of the Dofus and legendary items from the texts of the public dofusdude API.
// Run: DOFUS_RAW=/folder/with/the/json/files node scripts/dofus-raw.mjs
import { readFileSync, writeFileSync } from "node:fs";

const RAW = process.env.DOFUS_RAW;
if (!RAW) throw new Error("DOFUS_RAW: the folder holding breeds.json, fr.json and en.json");
const OUT = new URL("../src/games/dofus/data/", import.meta.url);
const read = (f) => JSON.parse(readFileSync(`${RAW}/${f}.json`, "utf8"));
const [fr, en] = ["fr", "en"].map((l) => read(l).entries);
const strip = (s) => (s ?? "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
const both = (id) => [strip(fr[id]), strip(en[id])];
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const steps = (l) => l.Array.map((x) => x.values.Array);

const classes = read("breeds").references.RefIds.map((r) => r.data).filter((b) => b?.shortNameId).map((b) => {
  const [n, e] = both(b.shortNameId);
  const s = slug(n);
  return {
    i: b.id, s, n, e, d: both(b.descriptionId), g: both(b.gameplayDescriptionId),
    // Our own drawing of the class (HeroFigure, cropped on the head).
    img: `/games/dofus/classes/${s}.webp`,
    cost: { vit: steps(b.statsPointsForVitality), wis: steps(b.statsPointsForWisdom), str: steps(b.statsPointsForStrength), int: steps(b.statsPointsForIntelligence), cha: steps(b.statsPointsForChance), agi: steps(b.statsPointsForAgility) },
  };
}).sort((a, b) => a.i - b.i);
if (classes.length !== 20) throw new Error(`${classes.length} classes, 20 expected`);
writeFileSync(new URL("classes.json", OUT), JSON.stringify(classes));

// Items nobody can get (neither sold, crafted nor dropped) are kept but flagged: La Forge never proposes them.
// A weapon aims in a line (`l`), in diagonal too (`d`), on a zone larger than one cell (`z`), and its damage drops by 10% per cell
// away from the aimed one, `s` times at most. The zone of a type reads "V1,10,2": shape V, size 1, 10% less per cell, twice at most.
const rows = (f) => read(f).references.RefIds.map((r) => r.data).filter(Boolean);
const SALEABLE = 1 << 10;
const raw = new Map(rows("items").filter((d) => d.nameId != null && d.typeId != null).map((d) => [d.id, d]));
const zones = new Map(rows("item_types").map((d) => [d.id, d.rawZone]));
const crafted = new Set(rows("recipes").map((d) => d.resultId));
const items = JSON.parse(readFileSync(new URL("items.json", OUT), "utf8"));
for (const it of items) {
  const d = raw.get(it.i);
  if (!d) throw new Error(`Item ${it.i} is not in the raw files: another game version?`);
  delete it.u;
  if (!(d.m_flags & SALEABLE) && !crafted.has(it.i) && !d.dropMonsterIds.Array.length && !d.dropTemporisMonsterIds.Array.length) it.u = 1;
  if (!it.w) continue;
  for (const k of ["l", "d", "z", "s"]) delete it.w[k];
  if (d.castInLine) it.w.l = 1;
  if (d.castInDiagonal) it.w.d = 1;
  const [zone, ...rest] = (zones.get(d.typeId) || "P").split(",");
  if (zone === "P") continue;
  const [step, most] = rest.slice(-2).map(Number);
  if (step !== 10) throw new Error(`Weapon ${it.i}: the damage drops by ${step}%, only 10% is known`);
  Object.assign(it.w, { z: zone, s: most });
}
writeFileSync(new URL("items.json", OUT), JSON.stringify(items));

/** "{{spell,8394,1::Jaune Ocre}} :\n• At the start..." -> the name, then the lines. */
const told = (item) => {
  const line = (item?.effects ?? []).map((e) => e.formatted).find((f) => f?.startsWith("{{spell,"));
  const m = line && /^\{\{spell,\d+,\d+::(.*?)\}\}\s*:?\s*([\s\S]*)$/.exec(line);
  if (!m) return null;
  const lines = m[2].replace(/<[^>]*>/g, "").replace(/\{\{[^}]*?::(.*?)\}\}/g, "$1").split("\n").map((x) => x.replace(/^\s*•\s*/, "").replace(/\s+/g, " ").trim()).filter(Boolean);
  return lines.length && !lines.some((x) => x.includes("{")) ? [m[1], lines] : null;
};
const all = async (l) => {
  const r = await fetch(`https://api.dofusdu.de/dofus3/v1/${l}/items/equipment/all`, { headers: { "User-Agent": "1DIFF data snapshot (onediff.app)" } });
  if (!r.ok) throw new Error(`${r.status} ${l}`);
  return new Map((await r.json()).items.map((i) => [i.ankama_id, i]));
};
const [itemsFr, itemsEn] = await Promise.all([all("fr"), all("en")]);
const passives = {};
for (const { i } of items) {
  const [a, b] = [told(itemsFr.get(i)), told(itemsEn.get(i))];
  if (a && b) passives[i] = [a[0], b[0], a[1], b[1]];
}
writeFileSync(new URL("passives.json", OUT), JSON.stringify(passives));
console.log(`${classes.length} classes, ${Object.keys(passives).length} passives`);
