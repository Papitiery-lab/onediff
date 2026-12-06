// Builds src/games/aoe4/tools/data/pro-armies.json: what top players really build with each
// civilization, in Feudal and in Castle, counted from aoe4world game summaries of recent games
// of the top of the 1v1 and team ladders. Used by the game plan (tools/armies.ts) to keep each
// civ's army close to what is played at the top.
//
// Usage: node scripts/aoe4-pro-armies.mjs [games=200] [days=14]
// Polite: one request at a time, 1.2 s apart (about 230 requests).
import { mkdirSync, writeFileSync } from "node:fs";

const SITE = "https://aoe4world.com";
const UA = { "User-Agent": "1DIFF/0.1 (+https://github.com/Papitiery-lab/replay-lab)" };
const [maxGames = 200, days = 14] = process.argv.slice(2).map(Number);
const since = new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (url) => {
  await wait(1200);
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
};

// pbgid → data.aoe4world unit id, combat land units only.
const units = (await (await fetch("https://data.aoe4world.com/units/all-unified.json", { headers: UA })).json()).data;
const unitOf = new Map();
for (const u of units)
  for (const v of u.variations)
    if (v.classes.includes("land_military") && !v.classes.includes("siege") && !v.classes.includes("ship") && !/scout/.test(u.id))
      unitOf.set(v.pbgid, u.id.replace(/-/g, "_"));

const games = new Map();
for (const [board, lbs, perBoard] of [["rm_solo", ["rm_1v1"], maxGames * 0.6], ["rm_team", ["rm_2v2", "rm_3v3", "rm_4v4"], maxGames * 0.4]]) {
  const ids = [];
  for (let page = 1; page <= 2; page++) ids.push(...(await get(`${SITE}/api/v0/leaderboards/${board}?page=${page}`)).players.map((p) => p.profile_id));
  let taken = 0;
  outer: for (const lb of lbs)
    for (let i = 0; i < ids.length; i += 50)
      for (let page = 1; page <= 2; page++) {
        const data = await get(`${SITE}/api/v0/games?leaderboard=${lb}&profile_ids=${ids.slice(i, i + 50).join(",")}&since=${since}&limit=50&page=${page}`);
        for (const g of data.games ?? []) {
          if (g.ongoing || (g.duration ?? 0) < 600 || games.has(g.game_id)) continue;
          games.set(g.game_id, { id: g.game_id, player: g.teams[0][0].player.profile_id });
          if (++taken >= perBoard / lbs.length * (lbs.indexOf(lb) + 1)) continue outer;
        }
        if (!data.next_page) break;
      }
}

const out = {};
let read = 0;
for (const g of games.values()) {
  let s;
  try {
    s = await get(`${SITE}/players/${g.player}/games/${g.id}/summary?camelize=true`);
  } catch {
    continue;
  }
  read++;
  for (const p of s.players ?? []) {
    const bo = p.buildOrder ?? [];
    const ageAt = (n) => bo.find((b) => b.type === "Age" && b.icon?.endsWith(`_${n}`))?.finished?.[0];
    const feudal = ageAt(2), castle = ageAt(3), imperial = ageAt(4);
    if (feudal == null) continue;
    const civ = (out[p.civilization] ??= { games: 0, 2: {}, 3: {} });
    civ.games++;
    for (const b of bo) {
      const id = b.type === "Unit" && unitOf.get(b.pbgid);
      if (!id) continue;
      for (const t of b.finished ?? []) {
        const age = t >= feudal && (castle == null || t < castle) ? 2 : castle != null && t >= castle && (imperial == null || t < imperial) ? 3 : null;
        if (age) civ[age][id] = (civ[age][id] ?? 0) + 1;
      }
    }
  }
}
mkdirSync("src/games/aoe4/tools/data", { recursive: true });
writeFileSync("src/games/aoe4/tools/data/pro-armies.json", JSON.stringify({ generatedAt: new Date().toISOString(), since, games: read, civs: out }));
console.log(read, "summaries,", Object.keys(out).length, "civs");
