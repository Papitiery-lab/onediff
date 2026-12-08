// Large-scale AoE IV sample for 1DIFF (08/12). Polite to aoe4world: one request at a time,
// 1.5 s apart, backoff on 429/5xx, everything cached (rerun only fetches what is missing).
// Usage: node scripts/aoe4-audit/collect.mjs <outDir> [perBracket=60] [listPages=14]
// (behind a proxy: NODE_USE_ENV_PROXY=1). aoe4world serves 19 pages of recent games at most.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const API = "https://aoe4world.com/api/v0";
const SITE = "https://aoe4world.com";
const UA = { "User-Agent": "1DIFF/0.1 (https://onediff.app; contact: Discord Papitiery)" };
const [out, perBracket = 60, listPages = 30] = [process.argv[2], ...process.argv.slice(3).map(Number)];
mkdirSync(join(out, "lists"), { recursive: true });
mkdirSync(join(out, "summaries"), { recursive: true });

const MODES = ["rm_1v1", "rm_2v2", "rm_3v3", "rm_4v4"];
const MIN_PATCH = 12388; // 17.1
const MIN_DURATION = 8 * 60;
// Brackets on the game's average rating (MMR when no rating yet), RANK_TIERS of the site.
const BRACKETS = [
  ["bronze-argent", 0, 700],
  ["or", 700, 1000],
  ["platine", 1000, 1200],
  ["diamant", 1200, 1400],
  ["conquerant", 1400, 9999],
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let requests = 0;
async function getJson(url, attempt = 0) {
  await wait(1500);
  requests++;
  let res;
  try {
    res = await fetch(url, { headers: UA });
  } catch (e) {
    if (attempt >= 4) throw e;
    await wait(10_000 * (attempt + 1));
    return getJson(url, attempt + 1);
  }
  if (res.status === 429 || res.status >= 500) {
    if (attempt >= 4) throw new Error(`${url}: ${res.status}`);
    await wait(20_000 * (attempt + 1));
    return getJson(url, attempt + 1);
  }
  if (!res.ok) return { __status: res.status };
  return res.json();
}
const cached = async (file, load) => {
  const path = join(out, file);
  if (existsSync(path)) return JSON.parse(readFileSync(path, "utf8"));
  const data = await load();
  if (data?.__status === undefined) writeFileSync(path, JSON.stringify(data));
  return data;
};

const rating = (g) => g.average_rating ?? g.average_mmr ?? null;
const bracketOf = (r) => BRACKETS.find(([, lo, hi]) => r >= lo && r < hi)?.[0];
const usable = (g, size) => {
  if (g.ongoing || g.state === "new" || g.patch < MIN_PATCH || (g.duration ?? 0) < MIN_DURATION) return false;
  if (g.teams?.length !== 2) return false;
  const teams = g.teams.map((t) => t.map((p) => p.player));
  if (teams.some((t) => t.length !== size || t.some((p) => !p.civilization || !["win", "loss"].includes(p.result)))) return false;
  return teams[0][0].result !== teams[1][0].result;
};

// 1. Candidates: the global stream of recent games (every rank), plus the games of the top of
// the ladders (Conqueror and Diamond are rare in the global stream).
const pool = new Map(); // gameId -> game
for (const mode of MODES) {
  for (let page = 6; page <= Math.min(19, 5 + listPages); page++) {
    const d = await cached(`lists/${mode}-p${page}.json`, () => getJson(`${API}/games?leaderboard=${mode}&limit=50&page=${page}`));
    for (const g of d.games ?? []) pool.set(g.game_id, g);
  }
  console.log(`${mode}: pool ${pool.size} after global pages (${requests} req)`);
}
const top = { rm_1v1: [], team: [] };
for (const [key, lb] of [["rm_1v1", "rm_solo"], ["team", "rm_team"]]) {
  for (let page = 1; page <= 4; page++) {
    const d = await cached(`lists/ladder-${lb}-p${page}.json`, () => getJson(`${API}/leaderboards/${lb}?per_page=50&page=${page}`));
    top[key].push(...(d.players ?? []).map((p) => p.profile_id));
  }
}
for (const mode of MODES) {
  const ids = mode === "rm_1v1" ? top.rm_1v1 : top.team;
  for (let i = 0; i < ids.length; i += 50) {
    for (let page = 1; page <= 2; page++) {
      const d = await cached(`lists/top-${mode}-b${i / 50}-p${page}.json`, () =>
        getJson(`${API}/games?leaderboard=${mode}&profile_ids=${ids.slice(i, i + 50).join(",")}&limit=50&page=${page}`),
      );
      for (const g of d.games ?? []) pool.set(g.game_id, g);
    }
  }
  console.log(`${mode}: pool ${pool.size} after ladder top (${requests} req)`);
}

// 2. Stratified pick: per mode and bracket, up to perBracket games, newest first, spread over maps.
const picked = [];
for (const mode of MODES) {
  const size = Number(mode[3]);
  const games = [...pool.values()].filter((g) => g.kind === mode && usable(g, size) && rating(g) != null);
  for (const [name] of BRACKETS) {
    const inB = games.filter((g) => bracketOf(rating(g)) === name).sort((a, b) => b.started_at.localeCompare(a.started_at));
    const chosen = inB.slice(0, perBracket);
    console.log(`${mode} ${name}: ${chosen.length}/${inB.length}`);
    for (const g of chosen) picked.push({ mode, bracket: name, game: g });
  }
}
writeFileSync(join(out, "picked.json"), JSON.stringify(picked.map((p) => ({ mode: p.mode, bracket: p.bracket, gameId: p.game.game_id, rating: rating(p.game), map: p.game.map, patch: p.game.patch, duration: p.game.duration, teams: p.game.teams }))));

// 3. Full summaries (gzip). Try up to two players of the game: a private history answers 404.
let fetched = 0, missing = 0;
for (const { game } of picked) {
  const file = join(out, "summaries", `${game.game_id}.json.gz`);
  const miss = join(out, "summaries", `${game.game_id}.404`);
  if (existsSync(file) || existsSync(miss)) continue;
  const ids = game.teams.flat().map((t) => t.player.profile_id);
  let s = null;
  for (const pid of [ids[0], ids[ids.length - 1]]) {
    const r = await getJson(`${SITE}/players/${pid}/games/${game.game_id}/summary?camelize=true`);
    if (!r.__status) { s = r; break; }
  }
  if (!s) { writeFileSync(miss, ""); missing++; continue; }
  writeFileSync(file, gzipSync(JSON.stringify(s)));
  fetched++;
  if (fetched % 50 === 0) console.log(`summaries: ${fetched} fetched, ${missing} private (${requests} req)`);
}
console.log(`done. ${fetched} summaries, ${missing} private, ${requests} requests.`);
