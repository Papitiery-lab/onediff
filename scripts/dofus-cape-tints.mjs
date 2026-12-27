// Three colours (main, dark, light) read from the picture of each cape, for the cape drawn on the character.
// Run after scripts/dofus-snapshot.mjs: node scripts/dofus-cape-tints.mjs   (only the pictures not read yet are downloaded)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const DATA = new URL("../src/games/dofus/data/", import.meta.url);
const OUT = new URL("cape-tints.json", DATA);
const known = existsSync(OUT) ? JSON.parse(readFileSync(OUT)) : {};
const icons = [...new Set(JSON.parse(readFileSync(new URL("items.json", DATA))).filter((i) => i.k === "cloak").map((i) => i.ic))].sort((a, b) => a - b);

const lum = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
const sat = (c) => (Math.max(...c) ? (Math.max(...c) - Math.min(...c)) / Math.max(...c) : 0);
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const hex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const scale = (c, k) => (k > 1 ? c.map((v) => v + (255 - v) * (k - 1)) : c.map((v) => v * k));

async function tint(ic) {
  const r = await fetch(`https://api.dofusdu.de/dofus3/v1/img/item/${ic}-64.png`, { headers: { "User-Agent": "1DIFF data snapshot (onediff.app)" } });
  if (!r.ok) return null;
  const { data } = await sharp(Buffer.from(await r.arrayBuffer())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // Pixels grouped by near colour, each group kept as its mean.
  const groups = new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const k = (data[i] >> 5) * 64 + (data[i + 1] >> 5) * 8 + (data[i + 2] >> 5);
    const g = groups.get(k) ?? [0, 0, 0, 0];
    groups.set(k, [g[0] + data[i], g[1] + data[i + 1], g[2] + data[i + 2], g[3] + 1]);
  }
  const all = [...groups.values()].map(([a, b, c, n]) => ({ c: [a / n, b / n, c / n], n }));
  if (!all.length) return null;
  const best = (list, score) => list.reduce((b, x) => (!b || score(x) > score(b) ? x : b), null)?.c;
  const main = best(all.filter(({ c }) => lum(c) > 45 && lum(c) < 215), ({ c, n }) => n * (0.4 + sat(c))) ?? best(all, ({ n }) => n);
  const dark = scale(main, 0.55);
  const light = best(all.filter(({ c }) => lum(c) > lum(main) + 25), ({ c, n }) => n * far(c, main)) ?? scale(main, 1.45);
  return [hex(main), hex(dark), hex(light)];
}

const todo = icons.filter((ic) => !known[ic]);
for (let i = 0; i < todo.length; i += 6) {
  await Promise.all(todo.slice(i, i + 6).map(async (ic) => { const t = await tint(ic); if (t) known[ic] = t; }));
}
const lines = icons.filter((ic) => known[ic]).map((ic) => `"${ic}":${JSON.stringify(known[ic])}`);
writeFileSync(OUT, `{\n${lines.join(",\n")}\n}\n`);
console.log(`${lines.length} capes, ${todo.length} read, ${icons.length - lines.length} without a picture`);
