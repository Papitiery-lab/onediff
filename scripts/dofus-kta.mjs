// Dofus tournaments of the KTA (ktarena.com), read from their public pages with their written consent (28/12/2026).
// Their condition: never slow their site down. One request at a time, five seconds apart, and a finished tournament is
// read once: its pages stay in the cache folder. Keep it that way, and remove the section if they ever ask.
//   node scripts/dofus-kta.mjs [cache folder]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const SITE = "https://ktarena.com";
const CACHE = process.argv[2] ?? "/tmp/kta";
const OUT = new URL("../src/games/dofus/data/kta.json", import.meta.url);
/** Tournaments to show, newest first. `open`: not finished, so its pages are read again at each run. */
const LIST = [
  { id: 270, slug: "joutes-de-chercheurs-dogrines", open: true, partner: true },
  { id: 269, slug: "dofus-championship", open: true },
  { id: 268, slug: "silver-championship", open: true },
  { id: 267, slug: "bronze-tournament", open: true },
  { id: 266, slug: "dofus-leagues-qualifier" },
  { id: 264, slug: "mafia-tournament", partner: true },
  { id: 263, slug: "dofus-cup" },
  { id: 257, slug: "dofus-championship" },
  { id: 255, slug: "dofus-championship-qualifier" },
];

mkdirSync(CACHE, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function page(path, open) {
  const file = `${CACHE}/${path.replace(/\W+/g, "_")}.html`;
  if (!open && existsSync(file)) return readFileSync(file, "utf8");
  await wait(5000);
  const res = await fetch(`${SITE}/fr/${path}`, { headers: { "User-Agent": "1DIFF (onediff.app)" }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  const text = await res.text();
  writeFileSync(file, text);
  return text;
}

const plain = (s) => s.replace(/<[^>]+>/g, " ").replace(/&#0?39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&eacute;/g, "é").replace(/&egrave;/g, "è").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
/** The rows a page hands to its table: JSON inside a JavaScript string. */
export function rows(html, fn) {
  const m = html.match(new RegExp(`${fn}\\(\\$\\.parseJSON\\('([\\s\\S]*?)'\\)`));
  return m ? JSON.parse(m[1].replace(/\\(u[0-9a-fA-F]{4}|[\s\S])/g, (_, c) => (c.length === 5 ? String.fromCharCode(parseInt(c.slice(1), 16)) : c === "\\" ? "\\" : c === "n" ? "\n" : c === "t" ? "\t" : c))) : [];
}
const SLUGS = new Set(JSON.parse(readFileSync(new URL("../src/games/dofus/data/classes.json", import.meta.url), "utf8")).map((c) => c.s));
/** "Xélor" is "xelor"; "Draft" (team never told) is nothing. */
const slugOf = (name) => { const s = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); return SLUGS.has(s) ? s : null; };
/** Names we do not repeat on our own pages. */
const HIDDEN = /\bkkk\b|nazi|hitler/i;
const day = (d) => d.split("/").reverse().join("-");
const uniq = (list) => [...new Set(list)];
const options = (html, id) => [...(html.match(new RegExp(`<select id="${id}"[\\s\\S]*?</select>`))?.[0] ?? "").matchAll(/value="(\d+)"[^>]*>([^<]*)/g)].map((m) => [m[1], plain(m[2])]);

/** One row of the matches table: the round, both teams and every game, with its map, classes and survivors. */
export function readMatch(html) {
  const teams = [...html.matchAll(/class="name"><a href="[^"]*\/equipe\/(\d+)"/g)].map((m) => +m[1]);
  if (teams.length !== 2) return null;
  const scores = [...html.matchAll(/class="score[^"]*">([^<]*)/g)].map((m) => +m[1] || 0);
  const games = html.split('<div class="game ').slice(1).flatMap((g) => {
    const sides = g.split(/<div class="team ?/).slice(1).map((x) => ({ out: x.match(/^\w*/)[0], alive: +(x.match(/class="alive">(\d+)/)?.[1] ?? 0), cls: [...x.matchAll(/classes\/[^"]*" title="([^"]+)"/g)].map((m) => slugOf(plain(m[1]))) }));
    if (sides.length !== 2) return [];
    // A game of a longer match that was never needed: no winner, and a side without classes.
    const known = sides.map((x) => (x.cls.length && x.cls.every(Boolean) ? x.cls : []));
    if (sides.every((x) => x.out !== "win") && known.some((x) => !x.length)) return [];
    return [{ map: g.match(/class="map">([^<]*)/)?.[1] ?? "", a: known[0], b: known[1], w: sides[0].out === "win" ? 1 : sides[1].out === "win" ? 2 : 0, left: Math.max(sides[0].alive, sides[1].alive) }];
  });
  return { round: plain(html.match(/class="round">([^<]*)/)?.[1] ?? ""), a: teams[0], b: teams[1], sa: scores[0] ?? 0, sb: scores[1] ?? 0, games };
}

async function read({ id, slug, open, partner }) {
  const path = `${id}-${slug}`;
  const info = await page(`${path}/informations`, open);
  const [, from, to] = info.match(/tournament_dates">\s*du (\S+) au (\S+?)\s*</) ?? [];
  const cal = await page(`${path}/calendrier`, open);
  const dates = cal.split('<div class="stage">').slice(1).flatMap((s) => {
    const title = plain(s.match(/class="title">([\s\S]*?)<\/div>/)?.[1] ?? "");
    const reg = s.match(/class="register dates">([^<]*)/);
    if (reg) return [{ stage: title, name: "", when: plain(reg[1]) }];
    return [...s.matchAll(/class="name">([\s\S]*?)<\/div>\s*<div class="dates">([\s\S]*?)<\/div>\s*(?:<div class="map">([\s\S]*?)<\/div>)?/g)].map((m) => ({ stage: title, name: plain(m[1]), when: plain(m[2]) }));
  });
  const teams = rows(await page(`${path}/participants`, open), "loadParticipantsTable").map((r) => ({
    id: +(r.name.match(/equipe\/(\d+)/)?.[1] ?? 0),
    name: HIDDEN.test(plain(r.name)) ? "[…]" : plain(r.name),
    // The name only: what follows in brackets is the player's account.
    players: [...r.players.matchAll(/title="([^"]*)"/g)].map((m) => plain(m[1]).replace(/ \(.*\)$/, "")),
  }));
  const stages = [];
  for (const s of uniq([...info.matchAll(/\/matchs\/(\d+)"/g)].map((m) => m[1]))) {
    const name = plain(info.match(new RegExp(`/matchs/${s}"[^>]*>([^<]*)`))?.[1] ?? "");
    const table = rows(await page(`${path}/classement/${s}`, open), "loadRankingsTable");
    const first = await page(`${path}/matchs/${s}`, open);
    const rounds = options(first, "rounds");
    const seen = new Map();
    for (const h of rounds.length ? rounds.map(([r]) => `${path}/matchs/${s}-undefined-${r}`) : [`${path}/matchs/${s}`])
      for (const r of rows(await page(h, open), "loadHTMLTable")) { const m = readMatch(r.html); if (m) seen.set(JSON.stringify(m), m); }
    stages.push({ id: +s, name, standings: table.map((r) => ({ team: +(r.name.match(/equipe\/(\d+)/)?.[1] ?? 0), rank: r.rank, points: r.points })), matches: [...seen.values()] });
  }
  return { id, slug, name: plain(info.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? slug), season: info.match(/data-season="([^"]*)"/)?.[1] ?? "", from: from && day(from), to: to && day(to), partner: !!partner, dates, teams, stages };
}

export { page, LIST };
if (process.argv[1]?.endsWith("dofus-kta.mjs")) {
  const tournaments = [];
  for (const x of LIST) tournaments.push(await read(x));
  writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString().slice(0, 10), tournaments }) + "\n");
  for (const t of tournaments) console.log(t.id, t.name, t.from, t.to, t.teams.length, "équipes", t.stages.map((s) => `${s.name}: ${s.matches.length} matchs, ${s.standings.length} classés`).join(" ; "));
}
