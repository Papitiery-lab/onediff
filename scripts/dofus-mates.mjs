// Who plays well with whom in a Kolizeum team (src/games/dofus/data/mates.json), read on the tournaments of KTArena (data/kta.json).
// For each class, the others it was played with at least 30 times and won at least half of those games with; the three best ones when there are fewer.
// Run it again after dofus-kta.mjs: node scripts/dofus-mates.mjs
import { readFileSync, writeFileSync } from "node:fs";

const DATA = new URL("../src/games/dofus/data/", import.meta.url);
const read = (n) => JSON.parse(readFileSync(new URL(n, DATA), "utf8"));
const pairs = new Map();
for (const t of read("kta.json").tournaments) for (const s of t.stages) for (const m of s.matches) for (const g of m.games) {
  if (!g.w) continue;
  for (const [team, won] of [[g.a, g.w === 1], [g.b, g.w === 2]]) for (const a of team) for (const b of team) if (a !== b) {
    const v = pairs.get(`${a},${b}`) ?? [0, 0];
    pairs.set(`${a},${b}`, [v[0] + 1, v[1] + Number(won)]);
  }
}
const out = {};
for (const { s } of read("classes.json")) {
  const l = [...pairs].filter(([k]) => k.startsWith(`${s},`)).map(([k, [n, w]]) => ({ cls: k.split(",")[1], n, rate: w / n })).sort((a, b) => b.rate - a.rate);
  const often = l.filter((x) => x.n >= 30);
  const good = often.filter((x) => x.rate >= 0.5);
  const kept = good.length >= 3 ? good : often.slice(0, 3);
  // A class too new for the tournaments goes with anybody.
  if (kept.length) out[s] = kept.map((x) => x.cls);
  console.log(s.padEnd(12), kept.map((x) => `${x.cls} ${Math.round(x.rate * 100)} % (${x.n})`).join(", "));
}
writeFileSync(new URL("mates.json", DATA), JSON.stringify(out).replace(/\],/g, "],\n") + "\n");
