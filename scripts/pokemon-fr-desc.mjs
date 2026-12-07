// Ajoute `frDesc` (description française) aux attaques, objets et talents de src/games/pokemon/data/*.json.
// Source : textes français des jeux dans PokeAPI (CSV, licence BSD-3), version de jeu la plus récente qui en a un.
// À relancer après `node scripts/pokemon-data.mjs`. Ce qui n'a pas de texte français reste sans frDesc
// (l'interface affiche alors la description anglaise, marquée « EN »).
import { readFileSync, writeFileSync } from "node:fs";
const PA = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/";
const DIR = new URL("../src/games/pokemon/data/", import.meta.url).pathname;
const get = async (f) => {
  const r = await fetch(PA + f);
  if (!r.ok) throw new Error(`${r.status} ${f}`);
  return r.text();
};
/** Lecteur CSV minimal (guillemets, virgules et retours à la ligne dans les champs). */
function parse(t) {
  const rows = [];
  let row = [], f = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') (t[i + 1] === '"' ? ((f += '"'), i++) : (q = false));
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ",") (row.push(f), (f = ""));
    else if (c === "\n") (row.push(f), rows.push(row), (row = []), (f = ""));
    else if (c !== "\r") f += c;
  }
  if (f || row.length) (row.push(f), rows.push(row));
  return rows.slice(1);
}
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const clean = (s) => s.replace(/\s*\n\s*/g, " ").replace(/\s+/g, " ").trim();

async function build(file, namesFile, flavorFile, idCol) {
  const idByName = new Map();
  for (const [id, lang, name] of parse(await get(namesFile))) if (lang === "9") idByName.set(norm(name), id);
  const best = new Map(); // id -> [versionGroup, text]
  for (const r of parse(await get(flavorFile))) {
    if (r[2] !== "5") continue;
    const v = Number(r[1]);
    const cur = best.get(r[0]);
    if (!cur || v >= cur[0]) best.set(r[0], [v, clean(r[3])]);
  }
  const data = JSON.parse(readFileSync(DIR + file, "utf8"));
  let n = 0;
  for (const [k, e] of Object.entries(data)) {
    const id = idByName.get(norm(file === "abilities.json" ? k : e.name));
    const t = id && best.get(id)?.[1];
    if (t) ((e.frDesc = t), n++);
    else delete e.frDesc;
  }
  writeFileSync(DIR + file, JSON.stringify(data));
  console.log(file, `${n}/${Object.keys(data).length} avec texte français`);
}
await build("moves.json", "move_names.csv", "move_flavor_text.csv");
await build("items.json", "item_names.csv", "item_flavor_text.csv");
await build("abilities.json", "ability_names.csv", "ability_flavor_text.csv");
