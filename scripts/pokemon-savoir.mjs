#!/usr/bin/env node
// Builds src/core/knowledge/pokemon.json from the reviewed lots of the savoir-videos branch (knowledge/raw/pokemon/lot-*.json).
//   node scripts/pokemon-savoir.mjs <folder with lot-*.json>
// Keeps doubles only (the 3v3 singles are left out), drops doubtful entries, adds the video date when the context gives it.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dir = process.argv[2];
if (!dir) {
  console.error("Usage: node scripts/pokemon-savoir.mjs <folder with lot-*.json>");
  process.exit(1);
}
const MONTHS = { janv: 1, "févr": 2, fevr: 2, mars: 3, avr: 4, mai: 5, juin: 6, juil: 7, "août": 8, aout: 8, sept: 9, oct: 10, nov: 11, "déc": 12, dec: 12 };
const dateOf = (ctx) => {
  const m = /du (\d{1,2})(?:er)? ([a-zéû]+)\.? (\d{4})/i.exec(ctx);
  const mo = m && MONTHS[m[2].toLowerCase().slice(0, 4).replace(/\.$/, "")] || (m && MONTHS[m[2].toLowerCase()]);
  return m && mo ? `${m[3]}-${String(mo).padStart(2, "0")}-${m[1].padStart(2, "0")}` : undefined;
};
const out = [];
for (const f of readdirSync(dir).filter((x) => /^lot-\d+\.json$/.test(x)).sort()) {
  for (const e of JSON.parse(readFileSync(join(dir, f), "utf8"))) {
    if (/douteux|supprim/i.test(e.verif ?? "")) continue;
    if (/3v3|simple|solo|bss/i.test(`${e.context} ${e.title}`)) continue;
    const { verif, ...rest } = e;
    const date = dateOf(e.context);
    out.push({ id: `pk-${e.video}-${out.length + 1}`, ...rest, ...(date ? { date } : {}) });
  }
}
const target = join(dirname(fileURLToPath(import.meta.url)), "../src/core/knowledge/pokemon.json");
writeFileSync(target, JSON.stringify(out, null, 1) + "\n");
console.log(out.length, "entries,", out.filter((e) => e.date).length, "dated");
