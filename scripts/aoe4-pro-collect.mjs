// Step 1 of the pro benchmarks (see docs/aoe4-pro-benchmarks.md): collects ranked 1v1 games of the
// best Conqueror players, civ by civ, and keeps a trimmed copy of each game summary in a cache folder.
// Step 2 (scripts/aoe4-pro-aggregate.mjs) turns that cache into src/games/aoe4/data/pro-benchmarks.json.
//
// Usage: node scripts/aoe4-pro-collect.mjs <cacheDir> [players=250] [perCiv=5] [perCivGames=40]
//
// Polite to aoe4world by design (they agreed on Discord, with care):
//  - User-Agent names the app and a contact, no "bot" or "spider";
//  - one request at a time, 1.5 s apart, 429/5xx backed off;
//  - everything is cached on disk, a rerun only fetches what is missing (no re-reading);
//  - ~1 100 requests for the whole run, spread over about 30 minutes, once per patch at most.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const API = "https://aoe4world.com/api/v0";
const SITE = "https://aoe4world.com";
const UA = { "User-Agent": "1DIFF/0.1 (https://onediff.app; contact: Discord Papitiery)" };
const [cacheDir, players = 250, perCiv = 5, perCivGames = 40] = [process.argv[2], ...process.argv.slice(3).map(Number)];
if (!cacheDir) throw new Error("Usage: node scripts/aoe4-pro-collect.mjs <cacheDir> [players] [perCiv] [perCivGames]");
mkdirSync(join(cacheDir, "summaries"), { recursive: true });

// Matchups asked for first (Martin, 07/12): Jin against Scots, Mongols, Vikings get a bigger sample.
const PRIORITY = { jin_dynasty: ["scots", "mongols", "vikings"] };
const PRIORITY_GAMES = 12;
const OTHER_PER_OPP = 4;
const MIN_DURATION = 8 * 60;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let requests = 0;
async function getJson(url, attempt = 0) {
  await wait(1500);
  requests++;
  const res = await fetch(url, { headers: UA });
  if (res.status === 429 || res.status >= 500) {
    if (attempt >= 4) throw new Error(`${url}: ${res.status}`);
    await wait(15_000 * (attempt + 1));
    return getJson(url, attempt + 1);
  }
  if (!res.ok) return { __status: res.status };
  return res.json();
}
const cached = async (file, load) => {
  const path = join(cacheDir, file);
  if (existsSync(path)) return JSON.parse(readFileSync(path, "utf8"));
  const data = await load();
  if (data?.__status === undefined) writeFileSync(path, JSON.stringify(data));
  return data;
};

// 1. The Conqueror ladder (solo ranked 1v1).
const ladder = [];
for (let page = 1; ladder.length < players; page++) {
  const lb = await cached(`ladder-${page}.json`, () => getJson(`${API}/leaderboards/rm_solo?per_page=50&page=${page}`));
  if (!lb.players?.length) break;
  for (const p of lb.players) if (String(p.rank_level ?? "").startsWith("conqueror")) ladder.push({ id: p.profile_id, name: p.name, rating: p.rating, rank: p.rank });
  if (page >= 8) break;
}
ladder.length = Math.min(ladder.length, players);
console.log(`ladder: ${ladder.length} Conqueror players`);

// 2. Their last 50 ranked 1v1 games (civ played, opponent civ, result, duration).
const rows = [];
for (const p of ladder) {
  const data = await cached(`games-${p.id}.json`, () => getJson(`${API}/players/${p.id}/games?leaderboard=rm_solo&limit=50`));
  for (const g of data.games ?? []) {
    const ps = g.teams?.flat().map((t) => t.player) ?? [];
    const me = ps.find((x) => x.profile_id === p.id);
    const opp = ps.find((x) => x.profile_id !== p.id);
    if (!me || !opp || ps.length !== 2 || !me.result || (g.duration ?? 0) < MIN_DURATION) continue;
    rows.push({ pid: p.id, gameId: g.game_id, civ: me.civilization, opp: opp.civilization, result: me.result, duration: g.duration, patch: g.patch, startedAt: g.started_at, map: g.map });
  }
}
console.log(`games: ${rows.length} (>= 8 min)`);

// 3. Per civ, the players who play it most (one-trick ponies first, then the best rated), then the games to read.
const civs = [...new Set(rows.map((r) => r.civ))].sort();
const picked = [];
for (const civ of civs) {
  const mine = rows.filter((r) => r.civ === civ);
  const byPlayer = new Map();
  for (const r of mine) byPlayer.set(r.pid, (byPlayer.get(r.pid) ?? 0) + 1);
  const rating = new Map(ladder.map((p) => [p.id, p.rating]));
  const best = [...byPlayer].sort((a, b) => b[1] - a[1] || rating.get(b[0]) - rating.get(a[0])).slice(0, perCiv).map(([id]) => id);
  const pool = mine.filter((r) => best.includes(r.pid)).sort((a, b) => (b.result === "win") - (a.result === "win") || b.startedAt.localeCompare(a.startedAt));
  const chosen = [];
  const perOpp = new Map();
  for (const r of pool) {
    const cap = PRIORITY[civ]?.includes(r.opp) ? PRIORITY_GAMES : OTHER_PER_OPP;
    const n = perOpp.get(r.opp) ?? 0;
    if (n >= cap || chosen.length >= Math.max(perCivGames, PRIORITY[civ] ? PRIORITY[civ].length * PRIORITY_GAMES : 0)) continue;
    perOpp.set(r.opp, n + 1);
    chosen.push(r);
  }
  // Priority matchups: any Conqueror player of the civ counts (not only the five main ones), wins and losses.
  for (const opp of PRIORITY[civ] ?? []) {
    const extra = mine.filter((r) => r.opp === opp && !chosen.some((c) => c.gameId === r.gameId && c.pid === r.pid));
    const wins = extra.filter((r) => r.result === "win").slice(0, PRIORITY_GAMES);
    const losses = extra.filter((r) => r.result === "loss").slice(0, 6);
    chosen.push(...wins, ...losses);
  }
  picked.push(...chosen);
  console.log(`${civ}: players ${best.length}, games ${chosen.length}/${pool.length}`);
}
writeFileSync(join(cacheDir, "picked.json"), JSON.stringify({ players: ladder, picked }));

// 4. Summaries, trimmed to the pro's player and the opponent's civ.
let done = 0;
for (const r of picked) {
  const file = `summaries/${r.pid}_${r.gameId}.json`;
  if (existsSync(join(cacheDir, file))) continue;
  const s = await getJson(`${SITE}/players/${r.pid}/games/${r.gameId}/summary?camelize=true`);
  done++;
  if (s.__status) { console.log(`skip ${r.gameId}: ${s.__status}`); continue; }
  const me = s.players?.find((p) => String(p.profileId) === String(r.pid));
  if (!me) continue;
  const trim = {
    ...r,
    duration: s.duration ?? r.duration,
    me: {
      civ: me.civilization,
      result: me.result,
      actions: me.actions ? { feudalAge: me.actions.feudalAge, castleAge: me.actions.castleAge, imperialAge: me.actions.imperialAge } : undefined,
      landmarks: (me.analysis?.landmarks ?? []).map((l) => ({ newAge: l.newAge, gameTime: l.gameTime })),
      buildOrder: me.buildOrder.map((b) => ({ icon: b.icon, type: b.type, finished: b.finished, constructed: b.constructed, destroyed: b.destroyed })),
    },
  };
  writeFileSync(join(cacheDir, file), JSON.stringify(trim));
  if (done % 50 === 0) console.log(`summaries: ${done} fetched…`);
}
console.log(`done. ${requests} requests.`);
