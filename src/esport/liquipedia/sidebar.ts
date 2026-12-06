import { LIQUIPEDIA, type Tournament } from "./tournaments";

// "Liquipedia:Tournaments": the small data page behind each wiki's sidebar, read with the light query API.
// Sections "*Upcoming", "*Ongoing", "*Completed"; one line per tournament:
// "** Page | Name | icon= | iconfile=… | startdate=Dec 18 | enddate=Dec 20". Dates have no year, enddate may be missing.

export type SidebarTournaments = { ongoing: Tournament[]; upcoming: Tournament[]; finished: Tournament[] };

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const SECTION: Record<string, keyof SidebarTournaments> = { upcoming: "upcoming", ongoing: "ongoing", completed: "finished" };
const DAY = 86400000;

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** "Dec 18" → its month and day, or null. */
function monthDay(s: string | undefined): { m: number; d: number } | null {
  const match = s?.trim().match(/^([A-Z][a-z]{2})\w*\.? (\d{1,2})$/);
  if (!match) return null;
  const m = MONTHS.indexOf(match[1]);
  return m < 0 ? null : { m, d: Number(match[2]) };
}

const at = (y: number, md: { m: number; d: number }) => new Date(Date.UTC(y, md.m, md.d));

/**
 * Gives the dates their year from the section: upcoming events start from about now on, ongoing and
 * completed ones started before today. An end before its start falls in the next year (Dec 15 – Jan 31).
 */
function datesFor(section: keyof SidebarTournaments, start: { m: number; d: number }, end: { m: number; d: number } | null, today: Date) {
  const y = today.getUTCFullYear();
  let s = at(y, start);
  if (section === "upcoming" && s.getTime() < today.getTime() - 7 * DAY) s = at(y + 1, start);
  if (section !== "upcoming" && s.getTime() > today.getTime() + DAY) s = at(y - 1, start);
  let e = end ? at(s.getUTCFullYear(), end) : s;
  if (e < s) e = at(s.getUTCFullYear() + 1, end!);
  return { start: iso(s), end: iso(e) };
}

export function parseSidebarTournaments(wiki: string, text: string, today: Date): SidebarTournaments {
  const out: SidebarTournaments = { ongoing: [], upcoming: [], finished: [] };
  let section: keyof SidebarTournaments | null = null;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const head = line.match(/^\*\s*([A-Za-z]+)\s*$/);
    if (head) {
      section = SECTION[head[1].toLowerCase()] ?? null;
      continue;
    }
    if (!section || !line.startsWith("**")) continue;
    const parts = line.replace(/^\*\*\s*/, "").split("|").map((p) => p.trim());
    const [page, name] = parts;
    if (!page || !name) continue;
    const field = (k: string) => parts.find((p) => p.startsWith(`${k}=`))?.slice(k.length + 1).trim() || undefined;
    const start = monthDay(field("startdate"));
    const end = monthDay(field("enddate"));
    const dates = start ? datesFor(section, start, end, today) : { start: null, end: null };
    out[section].push({
      name,
      url: `${LIQUIPEDIA}/${wiki}/${page.replace(/ /g, "_")}`,
      tier: "",
      dates: [field("startdate"), field("enddate")].filter(Boolean).join(" – "),
      start: dates.start,
      end: dates.end,
      prize: null,
      location: null,
      participants: null,
      winner: null,
      runnerUp: null,
    });
  }
  // Soonest first for what's coming, latest first for what's done.
  out.upcoming.sort((a, b) => (a.start ?? "").localeCompare(b.start ?? ""));
  out.finished.sort((a, b) => (b.end ?? "").localeCompare(a.end ?? ""));
  return out;
}
