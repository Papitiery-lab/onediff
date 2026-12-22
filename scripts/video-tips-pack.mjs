#!/usr/bin/env node
// Packs the verified creator tips of one game into one JSON file the site reads (server side only).
// Usage: node scripts/video-tips-pack.mjs <dir of lot-*.json> <out.json>
// Source: branch savoir-videos, knowledge/raw/<game>/lot-NNN.json. Creator names are NOT kept:
// the site never names who said what (Martin's choice, as for Age of Empires IV).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const [dir, out] = process.argv.slice(2);
if (!dir || !out) throw new Error("usage: video-tips-pack.mjs <dir> <out.json>");
const rows = readdirSync(dir)
  .filter((f) => /^lot-\d+\.json$/.test(f))
  .sort()
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
const names = new Set(rows.map((r) => String(r.channel || "").replace(/_/g, " ").toLowerCase()).filter((n) => n.length > 3));
const seen = new Set();
const tips = [];
for (const r of rows) {
  if (r.verif === "douteux") continue;
  const text = `${r.title} ${r.context} ${r.fr}`;
  if (/dawn of war (1|i)\b|dow ?1\b|soulstorm|dark crusade/i.test(text)) continue;
  const id = createHash("sha1").update(`${r.video}|${r.title}|${r.kind}`).digest("hex").slice(0, 8);
  if (seen.has(id)) continue;
  seen.add(id);
  tips.push({ id, video: r.video, kind: r.kind, title: r.title, context: r.context, steps: r.steps ?? [], fr: r.fr, en: r.en, tags: r.tags ?? [], level: r.level });
}
const leaks = tips.filter((t) => [...names].some((n) => `${t.title} ${t.fr} ${t.en}`.toLowerCase().includes(n)));
if (leaks.length) console.warn(`creator name in ${leaks.length} tip(s):`, leaks.map((t) => t.id).join(" "));
writeFileSync(out, JSON.stringify(tips, null, 1) + "\n");
console.log(`${tips.length} tips from ${rows.length} rows`);
