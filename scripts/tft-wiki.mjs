// Champions (traits, sort, stats) et traits du set courant, depuis le wiki officiel de League of Legends
// (Module:TFTUnitData/data et Module:TFTTraitData/data, texte sous licence CC BY-SA 3.0).
//   node scripts/tft-wiki.mjs      (écrit src/games/tft/data/set.wiki.json, en anglais)
// Deux requêtes seulement. Lancé chaque jour par .github/workflows/tft-data.yml (le cloud de Claude n'atteint pas le wiki).
import { writeFileSync } from "node:fs";
import { buildSet, parseLua } from "./tft-wiki-lib.mjs";

const UA = { "User-Agent": "1DIFF/1.0 (https://onediff.app; github.com/Papitiery-lab/onediff)" };
const out = new URL("../src/games/tft/data/set.wiki.json", import.meta.url);

const ddVersion = (await (await fetch("https://ddragon.leagueoflegends.com/api/versions.json")).json())[0];
const dd = await (await fetch(`https://ddragon.leagueoflegends.com/cdn/${ddVersion}/data/en_US/tft-champion.json`)).json();
const first = Object.values(dd.data)[0]?.id ?? "";
const current = Number(process.env.TFT_SET) || Number(first.match(/^DA_(\d+)_/)?.[1] ?? first.match(/(\d+)$/)?.[1]) || null;
if (!current) throw new Error("Set courant introuvable");

async function module(name) {
  const url = `https://wiki.leagueoflegends.com/en-us/api.php?format=json&action=query&prop=revisions&rvprop=content&rvslots=main&titles=${encodeURIComponent(name)}`;
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`Wiki ${res.status} pour ${name}`);
  const json = await res.json();
  return parseLua(Object.values(json.query.pages)[0].revisions[0].slots.main["*"]);
}

const set = buildSet(await module("Module:TFTUnitData/data"), await module("Module:TFTTraitData/data"), current);
console.log(`Set ${current} : ${set.champions.length} champions, ${set.traits.length} traits`);
if (set.champions.length < 10) {
  console.log("Le wiki n'a pas encore ce set : fichier inchangé.");
} else {
  writeFileSync(out, JSON.stringify({ ...set, source: "https://wiki.leagueoflegends.com/en-us/TFT:Teamfight_Tactics", license: "CC BY-SA 3.0" }));
}
