import { LIQUIPEDIA } from "./tournaments";
import { findTemplates, headings, parseTemplate, plain, type Template } from "./wikitext";

export type Game = { map: string | null; winner: 0 | 1 | 2; civs: [string | null, string | null]; vod: string | null };

export type Match = {
  /** Unique in the page: bracket id and match key ("ABCD:R2M1"). */
  key: string;
  id: string;
  /** Column in the bracket (R2M1 → 2), or the order in a match list. */
  round: number;
  /** Round name from Liquipedia ("Upper Bracket Quarterfinals"), translated by the page. */
  label: string | null;
  bestOf: number | null;
  /** ISO date-time in UTC, or a date alone (YYYY-MM-DD) when no hour is given. */
  date: string | null;
  opponents: [string | null, string | null];
  /** Members of each side when it is a team (2v2, 3v3, 4v4); one name for a solo player. Same order as `opponents`. */
  players: [string[], string[]];
  score: [number | null, number | null];
  winner: 0 | 1 | 2;
  games: Game[];
  streams: { platform: "twitch" | "youtube"; channel: string }[];
  vod: string | null;
  /** aoe2cm.net draft ids of the civilization drafts (civdraft, civdraft2…): bans and picks live there. */
  civDrafts: string[];
};

export type MatchGroup = { title: string | null; kind: "bracket" | "list"; matches: Match[] };
export type Stage = { title: string; groups: MatchGroup[] };

export type PrizeSlot = { from: number; to: number; usd: number | null; opponents: string[] };

export type Broadcaster = { name: string; stream: string | null };
export type BroadcastList = { kind: "main" | "alt" | "staff"; lang: string | null; position: string | null; people: Broadcaster[] };

export type TournamentPage = {
  page: string;
  url: string;
  name: string;
  tier: string | null;
  start: string | null;
  end: string | null;
  prizeUsd: number | null;
  organizer: string | null;
  location: string | null;
  type: string | null;
  format: string | null;
  version: string | null;
  series: string | null;
  maps: string[];
  links: { label: string; url: string }[];
  /** Sibling pages: main event, qualifiers… (the {{Tabs static}} on top of the page). */
  tabs: { name: string; page: string }[];
  prizes: PrizeSlot[];
  participants: string[];
  stages: Stage[];
  broadcasts: BroadcastList[];
};

const num = (v: string | undefined) => {
  const n = Number(plain(v).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && plain(v) !== "" ? n : null;
};
const orNull = (v: string | undefined) => plain(v) || null;

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const TZ: Record<string, number> = { utc: 0, gmt: 0, cet: 1, cest: 2, eet: 2, eest: 3, est: -5, edt: -4, cst: -6, cdt: -5, pst: -8, pdt: -7, kst: 9, jst: 9, sgt: 8, aest: 10, brt: -3, msk: 3 };

/** "November 22, 2026 - 14:00 {{abbr/GMT}}" → "2026-11-22T14:00:00.000Z"; "December 06, 2026" → "2026-12-06". */
export function parseMatchDate(raw: string | undefined): string | null {
  if (!raw) return null;
  const tz = raw.match(/\{\{\s*abbr\/([A-Za-z]+)\s*\}\}/i)?.[1]?.toLowerCase();
  const t = plain(raw);
  const m = t.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})(?:\s*-\s*(\d{1,2}):(\d{2}))?/);
  if (!m) return null;
  const month = MONTHS.indexOf(m[1].toLowerCase());
  if (month < 0) return null;
  const [y, d] = [Number(m[3]), Number(m[2])];
  if (m[4] === undefined) return `${y}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const offset = TZ[tz ?? "utc"] ?? 0;
  return new Date(Date.UTC(y, month, d, Number(m[4]) - offset, Number(m[5]))).toISOString();
}

const TEAM_TEMPLATE = /^(?:duo|trio|quad|quartet|team|[2-8])opponent$/i;

/** Team members, in the order Liquipedia lists them, for a {{DuoOpponent|A|B}} / {{TrioOpponent|A|B|C}} / {{Opponent|type=team|p1=A|p2=B}}. */
function teamMembers(t: Template): string[] {
  const positional = t.positional.map((p) => plain(p)).filter(Boolean);
  const named = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => plain(t.named[`p${i}`])).filter(Boolean);
  const list = TEAM_TEMPLATE.test(t.name) ? [...positional, ...named] : /^(duo|trio|quad|team)$/i.test(plain(t.named.type)) ? named : [];
  return list.filter((n) => n.toLowerCase() !== "tbd");
}

/** One key per team whatever the order or the case Liquipedia writes its players in ("Mokomi + Jiglypuf62" = "jiglypuf62 + MOKOMI"). */
export function teamName(members: string[]): string {
  return [...members].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()) || a.localeCompare(b)).join(" + ");
}

/** Name of a {{SoloOpponent|X}} / {{1Opponent|p1=X}} / {{Opponent|X}}, or of a team ("A + B", sorted), or null for TBD. */
function opponentName(value: string | undefined): { name: string | null; players: string[]; score: number | null } {
  const t = value ? parseTemplate(value) : null;
  if (!t) {
    const n = orNull(value);
    return { name: n, players: n ? [n] : [], score: null };
  }
  const members = teamMembers(t);
  if (members.length > 1) return { name: teamName(members), players: members, score: num(t.named.score) };
  const name = plain(t.positional[0] ?? t.named.p1 ?? t.named["1"] ?? t.named.name ?? t.named.template);
  const ok = name && name.toLowerCase() !== "tbd" ? name : null;
  return { name: ok, players: ok ? [ok] : [], score: num(t.named.score) };
}

function parseGame(value: string): Game | null {
  const t = parseTemplate(value);
  if (!t) return null;
  const w = plain(t.named.winner);
  const map = orNull(t.named.map);
  const civs: [string | null, string | null] = [orNull(t.named.civs1)?.toLowerCase() ?? null, orNull(t.named.civs2)?.toLowerCase() ?? null];
  if (!map && w === "" && !civs[0] && !civs[1]) return null;
  return { map, winner: w === "1" ? 1 : w === "2" ? 2 : 0, civs, vod: orNull(t.named.vod) };
}

export function parseMatch(id: string, value: string, label: string | null, round: number): Match | null {
  const t = parseTemplate(value);
  if (!t || !/^match$/i.test(t.name)) return null;
  const o1 = opponentName(t.named.opponent1);
  const o2 = opponentName(t.named.opponent2);
  // Brackets are pre-filled with empty maps (sometimes "winner=1") before the players are known: ignore those.
  const known = Boolean(o1.name || o2.name);
  const games = (known ? Object.keys(t.named) : [])
    .filter((k) => /^map\d+$/.test(k))
    .sort((a, b) => Number(a.slice(3)) - Number(b.slice(3)))
    .map((k) => parseGame(t.named[k]))
    .filter((g): g is Game => g !== null);
  const won = (side: 1 | 2) => games.filter((g) => g.winner === side).length;
  const played = games.some((g) => g.winner !== 0);
  const score: [number | null, number | null] = [o1.score ?? (played ? won(1) : null), o2.score ?? (played ? won(2) : null)];
  const bestOf = num(t.named.bestof);
  let winner: 0 | 1 | 2 = plain(t.named.winner) === "1" ? 1 : plain(t.named.winner) === "2" ? 2 : 0;
  if (!winner && bestOf && score[0] !== null && score[1] !== null) {
    const need = Math.floor(bestOf / 2) + 1;
    if (score[0] >= need) winner = 1;
    else if (score[1] >= need) winner = 2;
  }
  const streams: Match["streams"] = [];
  for (const p of ["twitch", "youtube"] as const) {
    const ch = plain(t.named[p]);
    if (ch) streams.push({ platform: p, channel: ch });
  }
  return {
    key: id,
    id,
    round,
    label,
    bestOf,
    date: parseMatchDate(t.named.date),
    opponents: [o1.name, o2.name],
    players: [o1.players, o2.players],
    score,
    winner,
    games,
    streams,
    vod: orNull(t.named.vod) ?? games.find((g) => g.vod)?.vod ?? null,
    civDrafts: known
      ? Object.keys(t.named)
          .filter((k) => /^civdraft\d*$/.test(k))
          .sort()
          .map((k) => plain(t.named[k]))
          .filter((id) => /^[A-Za-z0-9]{4,12}$/.test(id))
      : [],
  };
}

function matchesOf(t: Template): Match[] {
  const out: Match[] = [];
  const useComments = !Object.keys(t.named).some((k) => k.endsWith("header"));
  for (const [key, value] of Object.entries(t.named)) {
    const m = key.match(/^(?:r(\d+))?m(\d+)$/);
    if (!m) continue;
    const id = key.toUpperCase();
    // Group brackets name their rounds with RxMyheader; full brackets put the name in a comment.
    const label = plain(t.named[`${key}header`]) || (useComments ? t.comments[key] : null) || null;
    const round = m[1] ? Number(m[1]) : Number(m[2]);
    const match = parseMatch(id, value, label, round);
    if (match) out.push(match);
  }
  // Bracket headers are only given on the first match of a round: carry them down the same round.
  out.sort((a, b) => a.round - b.round || matchIndex(a) - matchIndex(b));
  for (let i = 1; i < out.length; i++)
    if (!out[i].label && out[i - 1].round === out[i].round) out[i].label = out[i - 1].label;
  return out;
}

const matchIndex = (m: Match) => Number(m.id.replace(/^R\d+M/, "").replace(/^M/, ""));

function parsePrizes(text: string): PrizeSlot[] {
  const pool = findTemplates(text, /^(Solo|Team)?PrizePool$/i)[0];
  if (!pool) return [];
  const out: PrizeSlot[] = [];
  let place = 1;
  for (const raw of pool.positional) {
    const s = parseTemplate(raw);
    if (!s || !/^slot$/i.test(s.name)) continue;
    const count = num(s.named.count) ?? 1;
    const opponents = s.positional.map((p) => opponentName(p).name).filter((n): n is string => Boolean(n));
    out.push({ from: place, to: place + count - 1, usd: num(s.named.usdprize), opponents });
    place += count;
  }
  return out;
}

function parseParticipants(text: string, stages: Stage[]): string[] {
  const names = new Set<string>();
  for (const table of findTemplates(text, /^ParticipantTable$/i)) {
    const body = text.slice(table.start, table.end);
    for (const o of findTemplates(body, /Opponent$/i)) {
      const n = opponentName(body.slice(o.start, o.end)).name;
      if (n) names.add(n);
    }
    for (const [k, v] of Object.entries(table.named)) if (/^p\d+$/.test(k) && plain(v)) names.add(plain(v));
  }
  if (names.size === 0)
    for (const s of stages) for (const g of s.groups) for (const m of g.matches) for (const o of m.opponents) if (o) names.add(o);
  return [...names];
}

function parseBroadcasts(text: string): BroadcastList[] {
  const out: BroadcastList[] = [];
  for (const b of findTemplates(text, /^Broadcasts$/i)) {
    for (const raw of b.positional) {
      const l = parseTemplate(raw);
      if (!l || !/^Broadcasts\/List$/i.test(l.name)) continue;
      const kind = (l.positional[0] ?? "").toLowerCase();
      const people: Broadcaster[] = [];
      for (let i = 1; i < 30; i++) {
        const name = plain(l.named[`b${i}`]);
        if (!name) continue;
        const s = l.named[`b${i}stream`];
        const st = s ? parseTemplate(s) : null;
        people.push({ name, stream: st ? (st.positional[0] ?? null) : orNull(s) });
      }
      if (people.length)
        out.push({ kind: kind === "alt" ? "alt" : kind === "staff" ? "staff" : "main", lang: orNull(l.named.lang), position: orNull(l.named.position), people });
    }
  }
  return out;
}

function parseLinks(ib: Template): TournamentPage["links"] {
  const v = (k: string) => plain(ib.named[k]);
  const links: TournamentPage["links"] = [];
  if (v("web")) links.push({ label: "Site officiel", url: v("web") });
  if (v("rulebook")) links.push({ label: "Règlement", url: v("rulebook") });
  if (v("discord")) links.push({ label: "Discord", url: v("discord").startsWith("http") ? v("discord") : `https://discord.gg/${v("discord")}` });
  if (v("twitch")) links.push({ label: "Twitch", url: `https://www.twitch.tv/${v("twitch")}` });
  if (v("youtube")) links.push({ label: "YouTube", url: `https://www.youtube.com/${v("youtube").startsWith("@") ? v("youtube") : `@${v("youtube")}`}` });
  if (v("twitter")) links.push({ label: "X (Twitter)", url: `https://x.com/${v("twitter")}` });
  return links.filter((l) => /^https:\/\//.test(l.url));
}

/** A Liquipedia tournament page, from its wikitext. `page` is the wiki title ("EGC_Masters/2026/Winter"). */
export function parseTournamentPage(page: string, text: string): TournamentPage {
  const ib = findTemplates(text, /^Infobox league$/i)[0] ?? ({ named: {}, positional: [], comments: {}, name: "", start: 0, end: 0 } as Template);
  const v = (k: string) => orNull(ib.named[k]);

  const tabsT = findTemplates(text, /^Tabs static$/i)[0];
  const tabs: TournamentPage["tabs"] = [];
  if (tabsT)
    for (let i = 1; i < 20; i++) {
      const name = plain(tabsT.named[`name${i}`]);
      const link = plain(tabsT.named[`link${i}`]);
      if (name && link) tabs.push({ name, page: link.replace(/ /g, "_") });
    }

  const maps: string[] = [];
  for (let i = 1; i < 30; i++) {
    const m = plain(ib.named[`map${i}`]);
    if (m) maps.push(m);
  }

  // Match containers, each attached to the headings above it.
  const hs = headings(text);
  const stages: Stage[] = [];
  for (const t of findTemplates(text, /^(Bracket|BracketGroupToggle|Matchlist|SingleMatch)$/i)) {
    const above = hs.filter((h) => h.index < t.start);
    const stageH = [...above].reverse().find((h) => h.level <= 3);
    const groupH = [...above].reverse().find((h) => h.level === 4 && (!stageH || h.index > stageH.index));
    const stageTitle = stageH?.title && stageH.level === 3 ? stageH.title : (stageH?.title ?? "Résultats");
    const title = plain(t.named.title) || groupH?.title || null;
    const bracketId = plain(t.named.id) || String(t.start);
    const matches = matchesOf(t).map((m) => ({ ...m, key: `${bracketId}:${m.id}` })).sort((a, b) => a.round - b.round || matchIndex(a) - matchIndex(b));
    if (!matches.length) continue;
    let stage = stages.find((s) => s.title === stageTitle);
    if (!stage) stages.push((stage = { title: stageTitle, groups: [] }));
    stage.groups.push({ title, kind: /^matchlist$/i.test(t.name) ? "list" : "bracket", matches });
  }

  return {
    page,
    url: `${LIQUIPEDIA}/ageofempires/${page}`,
    name: v("name") ?? page.replace(/_/g, " "),
    tier: v("liquipediatier"),
    start: v("sdate") ?? v("date"),
    end: v("edate") ?? v("date"),
    prizeUsd: num(ib.named.prizepoolusd) ?? num(ib.named.prizepool),
    organizer: v("organizer"),
    location: v("country") ?? v("city"),
    type: v("type"),
    format: v("format"),
    version: v("version"),
    series: v("series"),
    maps,
    links: parseLinks(ib),
    tabs,
    prizes: parsePrizes(text),
    participants: parseParticipants(text, stages),
    stages,
    broadcasts: parseBroadcasts(text),
  };
}

/** Liquipedia civilization codes in {{Map|civs1=…}} → aoe4world slugs (for flags and names). */
export const LP_CIVS: Record<string, string> = {
  abb: "abbasid_dynasty",
  ayy: "ayyubids",
  byz: "byzantines",
  chi: "chinese",
  del: "delhi_sultanate",
  ord: "order_of_the_dragon",
  otd: "order_of_the_dragon",
  eng: "english",
  fre: "french",
  goh: "golden_horde",
  gol: "golden_horde",
  hol: "house_of_lancaster",
  hre: "holy_roman_empire",
  jap: "japanese",
  jea: "jeanne_darc",
  jda: "jeanne_darc",
  jin: "jin_dynasty",
  knt: "knights_templar",
  kte: "knights_templar",
  mac: "macedonian_dynasty",
  mal: "malians",
  mon: "mongols",
  ott: "ottomans",
  rus: "rus",
  sco: "scots",
  sen: "sengoku_daimyo",
  tug: "tughlaq_dynasty",
  vik: "vikings",
  zhu: "zhu_xis_legacy",
  zxl: "zhu_xis_legacy",
};
