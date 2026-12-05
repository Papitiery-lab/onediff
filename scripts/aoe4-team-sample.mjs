// Builds src/games/aoe4/tools/data/team-sample.json: civilization pairs in ranked team games
// (2v2, 3v3, 4v4), counted from a sample of recent aoe4world games played by the top of the
// team ladder. Used by the team composition tool (src/games/aoe4/tools/teams.ts).
//
// Usage: node scripts/aoe4-team-sample.mjs [days=28] [players=200] [pages=12]
// Polite by design: one request at a time, 1.2 s apart (about 150 requests in all).
import { mkdirSync, writeFileSync } from "node:fs";

const API = "https://aoe4world.com/api/v0";
const UA = { "User-Agent": "1DIFF/0.1 (+https://github.com/Papitiery-lab/replay-lab)" };
const [days = 28, players = 200, pages = 12] = process.argv.slice(2).map(Number);
const MODES = ["rm_2v2", "rm_3v3", "rm_4v4"];
const since = new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (path) => {
  await wait(1200);
  const res = await fetch(`${API}${path}`, { headers: UA });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
};

const ids = [];
for (let page = 1; ids.length < players; page++) {
  const lb = await get(`/leaderboards/rm_team?page=${page}`);
  if (!lb.players?.length) break;
  ids.push(...lb.players.map((p) => p.profile_id));
}
const batches = [];
for (let i = 0; i < Math.min(ids.length, players); i += 50) batches.push(ids.slice(i, i + 50));

const add = (map, key, win) => {
  const v = (map[key] ??= [0, 0]);
  v[0] += win ? 1 : 0;
  v[1] += 1;
};

const out = { generatedAt: new Date().toISOString(), since, players: Math.min(ids.length, players), modes: {} };
for (const mode of MODES) {
  const seen = new Map();
  for (const batch of batches) {
    for (let page = 1; page <= pages; page++) {
      const data = await get(`/games?leaderboard=${mode}&profile_ids=${batch.join(",")}&since=${since}&limit=50&page=${page}`);
      for (const g of data.games ?? []) seen.set(g.game_id, g);
      if (!data.next_page || (data.games ?? []).length < 50) break;
    }
  }
  const size = Number(mode[3]);
  const m = { games: 0, rating: 0, civs: {}, pairs: {}, vs: {} };
  for (const g of seen.values()) {
    if (g.ongoing || g.teams?.length !== 2) continue;
    const teams = g.teams.map((t) => t.map((p) => p.player));
    if (teams.some((t) => t.length !== size || t.some((p) => !p.civilization || !["win", "loss"].includes(p.result)))) continue;
    const won = teams.map((t) => t[0].result === "win");
    if (won[0] === won[1]) continue;
    m.games += 1;
    m.rating += g.average_rating ?? 0;
    teams.forEach((team, i) => {
      const civs = team.map((p) => p.civilization).sort();
      for (const c of civs) add(m.civs, c, won[i]);
      for (let a = 0; a < civs.length; a++)
        for (let b = a + 1; b < civs.length; b++) add(m.pairs, `${civs[a]}+${civs[b]}`, won[i]);
      for (const c of civs) for (const e of teams[1 - i]) add(m.vs, `${c}>${e.civilization}`, won[i]);
    });
  }
  m.rating = m.games ? Math.round(m.rating / m.games) : 0;
  out.modes[mode] = m;
  console.log(mode, seen.size, "games seen,", m.games, "kept, average rating", m.rating);
}

mkdirSync("src/games/aoe4/tools/data", { recursive: true });
writeFileSync("src/games/aoe4/tools/data/team-sample.json", JSON.stringify(out));
