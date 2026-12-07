// Step 2 of the pro benchmarks: reads the cache of scripts/aoe4-pro-collect.mjs and writes
// src/games/aoe4/data/pro-benchmarks.json (medians and quartiles per civilization and per matchup).
// Marks are computed like the analysis does (analysis/aoe4.ts, villagers.ts, army.ts): same icon keys,
// same "military = everything that is not eco", villagers = villager + mounted + gilded villagers.
//
// Usage: node scripts/aoe4-pro-aggregate.mjs <cacheDir> [out=src/games/aoe4/data/pro-benchmarks.json]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [cacheDir, out = "src/games/aoe4/data/pro-benchmarks.json"] = process.argv.slice(2);
if (!cacheDir) throw new Error("Usage: node scripts/aoe4-pro-aggregate.mjs <cacheDir> [out]");

const CIV_SUFFIX = /_(ab|ay|by|ch|de|en|fr|gol|hl|hr|ja|je|jin|kt|ma|mac|mo|od|ot|ru|sco|sen|tug|vik|zx)$/;
const itemKey = (icon) => (icon.split("/").pop() ?? icon).replace(/^age\d_/, "").replace(/_grassland/, "").replace(/_\d+$/, "").replace(CIV_SUFFIX, "");
const ECO = /^(mounted_)?villager$|^scout$|fishing_boat|trade_ship|^trader$|transport|imperial_official|^monk|^prelate|^imam|^shaman|^scholar|^khan$/;
const TC = /^town_cent(er|re)(_capitol)?$|^capital_town_center$/;
const VIL = /^(mounted_|gilded_)?villager$/;
const MIN_MATCHUP = 3; // games needed to publish a matchup row
const MIN_DUR = { m5: 300, m8: 480, m10: 600, m12: 720 };

const marks = (g) => {
  const m = g.me;
  const age = (key, n) => (typeof m.actions?.[key]?.[0] === "number" ? m.actions[key][0] : (m.landmarks.find((l) => l.newAge === n)?.gameTime ?? null));
  const vil = [];
  const mil = [];
  const tcs = [];
  for (const b of m.buildOrder) {
    const k = itemKey(b.icon);
    if (b.type === "Unit") {
      const fin = b.finished.filter((t) => t > 0);
      if (VIL.test(k)) {
        vil.push(...fin);
      } else if (!ECO.test(k)) mil.push(...fin);
    } else if (b.type === "Building" && TC.test(k) && !/capitol|capital/.test(k)) {
      tcs.push(...(b.constructed.length ? b.constructed : b.finished).filter((t) => t > 0));
    }
  }
  const by = (L, t) => L.filter((x) => x <= t).length;
  const d = g.duration;
  const at = (min, L, t) => (d >= min ? by(L, t) : null);
  return {
    feudal: age("feudalAge", 2),
    castle: age("castleAge", 3),
    imperial: age("imperialAge", 4),
    villagers5: at(MIN_DUR.m5, vil, 300),
    villagers8: at(MIN_DUR.m8, vil, 480),
    villagers10: at(MIN_DUR.m10, vil, 600),
    villagers12: at(MIN_DUR.m12, vil, 720),
    mounted10: d >= 600 ? mountedBy(m, 600) : null,
    army7: at(420, mil, 420),
    army10: at(600, mil, 600),
    army12: at(720, mil, 720),
    firstArmy: mil.length ? Math.min(...mil) : null,
    secondTc: tcs.length ? Math.min(...tcs) : null,
    duration: d,
    win: m.result === "win" ? 1 : 0,
  };
};
function mountedBy(m, t) {
  let n = 0;
  for (const b of m.buildOrder) if (b.type === "Unit" && /^(mounted_|gilded_)villager$/.test(itemKey(b.icon))) n += b.finished.filter((x) => x > 0 && x <= t).length;
  return n;
}

const med = (L, q = 0.5) => {
  const a = L.filter((x) => typeof x === "number").sort((x, y) => x - y);
  if (!a.length) return null;
  const i = (a.length - 1) * q;
  const lo = Math.floor(i);
  return Math.round(a[lo] + (a[Math.ceil(i)] - a[lo]) * (i - lo));
};
const KEYS = ["feudal", "castle", "imperial", "villagers5", "villagers8", "villagers10", "villagers12", "mounted10", "army7", "army10", "army12", "firstArmy", "secondTc", "duration"];
const summarize = (rows) => {
  const s = { games: rows.length, players: new Set(rows.map((r) => r.pid)).size, winRate: Math.round((rows.reduce((n, r) => n + r.k.win, 0) / rows.length) * 100) / 100 };
  for (const key of KEYS) {
    const vals = rows.map((r) => r.k[key]);
    const n = vals.filter((v) => typeof v === "number").length;
    if (n < Math.min(3, rows.length)) continue;
    s[key] = { p25: med(vals, 0.25), med: med(vals), p75: med(vals, 0.75), n };
  }
  return s;
};

const MIN_PATCH = 12300; // 17.0.x and 17.1 only: older patches say little about today's builds
const rows = readdirSync(join(cacheDir, "summaries")).map((f) => {
  const g = JSON.parse(readFileSync(join(cacheDir, "summaries", f), "utf8"));
  return { pid: g.pid, civ: g.civ, opp: g.opp, patch: g.patch, startedAt: g.startedAt, k: marks(g) };
}).filter((r) => r.patch >= MIN_PATCH);
const civs = {};
for (const civ of [...new Set(rows.map((r) => r.civ))].sort()) {
  const mine = rows.filter((r) => r.civ === civ);
  const matchups = {};
  for (const opp of [...new Set(mine.map((r) => r.opp))].sort()) {
    const m = mine.filter((r) => r.opp === opp);
    if (m.length >= MIN_MATCHUP) matchups[opp] = summarize(m);
  }
  // Two schools of play: boom (second town center within 10 minutes) and pressure (later or never).
  const SCHOOL_TC = 600;
  const boom = mine.filter((r) => r.k.secondTc !== null && r.k.secondTc <= SCHOOL_TC);
  const pressure = mine.filter((r) => !(r.k.secondTc !== null && r.k.secondTc <= SCHOOL_TC));
  const schools = boom.length >= 3 && pressure.length >= 3 ? { boom: summarize(boom), pressure: summarize(pressure) } : undefined;
  civs[civ] = { ...summarize(mine), ...(schools && { schools }), matchups };
}
const patches = [...new Set(rows.map((r) => r.patch))].sort();
writeFileSync(
  out,
  JSON.stringify({
    generatedAt: new Date().toISOString().slice(0, 10),
    source: "aoe4world.com (ranked 1v1 summaries, Conqueror players)",
    patches,
    games: rows.length,
    note: "Seconds for times, counts for villagers/army. Medians and quartiles (p25/p75) per civilization and per matchup; matchups need 3+ games.",
    civs,
  }),
);
console.log(`${rows.length} games, ${Object.keys(civs).length} civs, patches ${patches.join(",")} -> ${out}`);
