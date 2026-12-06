import { parse, type HTMLElement } from "node-html-parser";

export const LIQUIPEDIA = "https://liquipedia.net";

export type Tournament = {
  name: string;
  url: string;
  tier: string;
  dates: string;
  start: string | null; // YYYY-MM-DD
  end: string | null;
  prize: string | null;
  location: string | null;
  participants: number | null;
  winner: string | null;
  runnerUp: string | null;
};

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const iso = (y: number, m: string, d: number) => {
  const i = MONTHS.indexOf(m);
  return i < 0 ? null : `${y}-${String(i + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

/** "Nov 16 – Dec 14, 2026", "Dec 10–20, 2026", "Sep 25, 2025 – Dec 31, 2026", "Jan 06, 2027". */
export function parseDates(s: string): [string | null, string | null] {
  const t = s.replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();
  let m = t.match(/^(\w{3}) (\d+)(?:, (\d{4}))? ?- ?(?:(\w{3}) )?(\d+), (\d{4})$/);
  if (m) {
    const y2 = Number(m[6]);
    const y1 = m[3] ? Number(m[3]) : y2;
    return [iso(y1, m[1], Number(m[2])), iso(y2, m[4] ?? m[1], Number(m[5]))];
  }
  m = t.match(/^(\w{3}) (\d+), (\d{4})$/);
  if (m) {
    const d = iso(Number(m[3]), m[1], Number(m[2]));
    return [d, d];
  }
  return [null, null];
}

const txt = (el: HTMLElement | null | undefined) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
const orNull = (s: string) => (s === "" || s === "-" || s === "TBD" ? null : s);

/** Rows of the "Age of Empires IV/Tournaments" page, as rendered by the wiki API (action=parse). */
export function parseTournaments(html: string): Tournament[] {
  const root = parse(html);
  const out: Tournament[] = [];
  for (const tr of root.querySelectorAll(".tournaments-listing tr.table2__row--body")) {
    const tds = tr.querySelectorAll("td");
    if (tds.length < 10) continue;
    const a = tr.querySelector("td.column__tournament a");
    if (!a) continue;
    const [start, end] = parseDates(txt(tds[4]));
    const place = txt(tds[6]);
    const flag = tds[6].querySelector(".flag img")?.getAttribute("title");
    const places = tr.querySelectorAll("td.column__placement").map((td) => orNull(txt(td.querySelector(".name"))));
    const participants = Number(txt(tds[7]));
    out.push({
      name: txt(a),
      url: LIQUIPEDIA + (a.getAttribute("href") ?? ""),
      tier: txt(tds[0]),
      dates: txt(tds[4]),
      start,
      end,
      prize: orNull(txt(tds[5])),
      location: orNull(flag && flag !== place ? `${place} (${flag})`.trim() : place),
      participants: Number.isFinite(participants) && participants > 0 ? participants : null,
      winner: places[0] ?? null,
      runnerUp: places[1] ?? null,
    });
  }
  return out;
}

const TIER_ORDER = ["S-Tier", "A-Tier", "B-Tier"];
export const tierRank = (tier: string) => {
  const i = TIER_ORDER.indexOf(tier);
  return i < 0 ? TIER_ORDER.length : i;
};

/** Splits by date (YYYY-MM-DD): ongoing, upcoming (soonest first), finished with a winner (latest first). */
export function splitTournaments(list: Tournament[], today: string) {
  const dedup = [...new Map(list.map((t) => [t.url, t])).values()];
  const ongoing = dedup
    .filter((t) => t.start && t.end && t.start <= today && today <= t.end)
    .sort((a, b) => tierRank(a.tier) - tierRank(b.tier) || a.end!.localeCompare(b.end!));
  const upcoming = dedup.filter((t) => t.start && t.start > today).sort((a, b) => a.start!.localeCompare(b.start!));
  const finished = dedup
    .filter((t) => t.end && t.end < today && t.winner)
    .sort((a, b) => b.end!.localeCompare(a.end!));
  return { ongoing, upcoming, finished };
}

/**
 * Rows of a tier page of any wiki (LoL, StarCraft II…) ("S-Tier Tournaments") rendered by the wiki API.
 * Columns: icon, tournament, dates, prize, location, participants, winner, runner-up.
 * The wiki writes "_" in class names as "&#95;": decoded before parsing.
 */
export function parseTierTournaments(html: string, tier: string): Tournament[] {
  const root = parse(html.replace(/&#95;/g, "_"));
  const out: Tournament[] = [];
  for (const tr of root.querySelectorAll(".tournaments-listing tr.table2__row--body")) {
    const tds = tr.querySelectorAll("td");
    const a = tr.querySelector("td.column__tournament a");
    if (!a || tds.length < 8) continue;
    const [start, end] = parseDates(txt(tds[2]));
    const loc = tds[4];
    const places = loc.querySelectorAll("span > span.flag").length
      ? loc.querySelectorAll(":scope > div > span").map((s) => txt(s))
      : [txt(loc)];
    const participants = Number(txt(tds[5]));
    const placements = tr.querySelectorAll("td.column__placement").map((td) => orNull(txt(td.querySelector(".name") ?? td)));
    out.push({
      name: txt(a),
      url: LIQUIPEDIA + (a.getAttribute("href") ?? ""),
      tier,
      dates: txt(tds[2]),
      start,
      end,
      prize: orNull(txt(tds[3])),
      location: orNull(places.filter(Boolean).join(", ")),
      participants: Number.isFinite(participants) && participants > 0 ? participants : null,
      winner: placements[0] ?? null,
      runnerUp: placements[1] ?? null,
    });
  }
  return out;
}
