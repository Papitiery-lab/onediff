import type { Match } from "@/esport/liquipedia/tournament";
import { intlLocale, type Lang } from "@/i18n/format";

/** Link to a 1DIFF tournament page from a Liquipedia page name ("EGC_Masters/2026/Winter"). */
export const tournamentHref = (page: string) =>
  `/aoe4/esport/tournois/${page
    .split("/")
    .map((s) => encodeURIComponent(s.replace(/ /g, "_")))
    .join("/")}`;

/** Link to a 1DIFF player page from a name as written on Liquipedia. */
export const playerHref = (name: string) => `/aoe4/esport/joueurs/${encodeURIComponent(name.replace(/ /g, "_"))}`;

const ROUND_WORDS: [RegExp, string][] = [
  [/^Grand Finals?$/i, "Grande finale"],
  [/^Upper Bracket Finals?$/i, "Finale du tableau principal"],
  [/^Lower Bracket Finals?$/i, "Finale du tableau des perdants"],
  [/^Upper Bracket Semifinals$/i, "Demi-finales du tableau principal"],
  [/^Lower Bracket Semifinals$/i, "Demi-finales du tableau des perdants"],
  [/^Upper Bracket Quarterfinals$/i, "Quarts du tableau principal"],
  [/^Lower Bracket Quarterfinals$/i, "Quarts du tableau des perdants"],
  [/^Upper Bracket Round (\d+)$/i, "Tableau principal, tour $1"],
  [/^Lower Bracket Round (\d+)$/i, "Tableau des perdants, tour $1"],
  [/^Round of (\d+)$/i, "Tour des $1"],
  [/^Round (\d+)$/i, "Tour $1"],
  [/^Quarterfinals$/i, "Quarts de finale"],
  [/^Semifinals$/i, "Demi-finales"],
  [/^Finals?$/i, "Finale"],
  [/^Third Place( Match)?$/i, "Match pour la 3e place"],
  [/^Opening Round$/i, "Premier tour"],
  [/^Opening Matches$/i, "Premier tour"],
  [/^Winners Round$/i, "Match des vainqueurs"],
  [/^Winners Match$/i, "Match des vainqueurs"],
  [/^Elimination Round$/i, "Match d'élimination"],
  [/^Elimination Match$/i, "Match d'élimination"],
  [/^Decider Round$/i, "Match décisif"],
  [/^Decider Match$/i, "Match décisif"],
];

/** French name of a Liquipedia round ("Upper Bracket Quarterfinals" → "Quarts du tableau principal"); English keeps Liquipedia's. */
export function roundLabel(label: string | null, lang: Lang = "fr"): string | null {
  if (!label) return null;
  if (lang === "en") return label;
  for (const [re, fr] of ROUND_WORDS) if (re.test(label)) return label.replace(re, fr);
  return label;
}

const STAGES: Record<string, string> = {
  "Group Stage": "Phase de groupes",
  Playoffs: "Phase finale",
  "Main Event": "Tournoi principal",
  Results: "Résultats",
  Bracket: "Tableau",
  "Swiss Stage": "Phase suisse",
};
export const stageLabel = (s: string, lang: Lang = "fr") =>
  lang === "en" ? s : STAGES[s] ?? s.replace(/^Group ([A-Z0-9]+)$/, "Groupe $1").replace(/^Qualifier #?(\d+)$/, "Qualification $1");

const TZ = "Europe/Paris";
/** "sam. 22 nov., 15:00" in Paris time; a date alone when no hour was given. */
export function matchDate(d: string | null, lang: Lang = "fr"): string | null {
  if (!d) return null;
  if (d.length === 10)
    return new Date(`${d}T12:00:00Z`).toLocaleDateString(intlLocale(lang), { weekday: "short", day: "numeric", month: "short", timeZone: TZ });
  return new Date(d).toLocaleString(intlLocale(lang), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ });
}

export const dayKey = (d: string | null) =>
  d ? (d.length === 10 ? d : new Date(d).toLocaleDateString("sv-SE", { timeZone: TZ })) : "";

/** A match is live from its start until it has a winner (at most five hours). */
export function isLive(m: Match, now: number): boolean {
  if (m.winner || !m.date || m.date.length === 10 || !m.opponents[0] || !m.opponents[1]) return false;
  const t = Date.parse(m.date);
  return t <= now && now < t + 5 * 3600 * 1000;
}

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "14 nov. – 6 déc. 2026" (or "14 Nov – 6 Dec 2026") from two ISO dates. */
export function dateRange(start: string | null, end: string | null, lang: Lang = "fr"): string | null {
  if (!start) return null;
  const p = (d: string) => {
    const [y, m, day] = d.split("-").map(Number);
    return { y, m: (lang === "en" ? MONTHS_EN : MONTHS)[m - 1], d: day };
  };
  const a = p(start);
  if (!end || end === start) return `${a.d} ${a.m} ${a.y}`;
  const b = p(end);
  if (a.y !== b.y) return `${a.d} ${a.m} ${a.y} – ${b.d} ${b.m} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${a.m} – ${b.d} ${b.m} ${b.y}`;
  return `${a.d}–${b.d} ${b.m} ${b.y}`;
}

export const usd = (n: number | null, lang: Lang = "fr") =>
  n === null ? null : lang === "en" ? "$" + n.toLocaleString("en-US") : `${n.toLocaleString("fr-FR")} $`;

const ordinalEn = (n: number) => {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${s}`;
};
/** "1", "5–6" → "1er", "5e–6e" (or "1st", "5th–6th"). */
export function place(from: number, to: number, lang: Lang = "fr") {
  const one = (n: number) => (lang === "en" ? ordinalEn(n) : n === 1 ? "1er" : `${n}e`);
  return from === to ? one(from) : `${one(from)}–${one(to)}`;
}

/** Current time, read once per request (server components render once, after the request data is read). */
export const requestTime = () => Date.now();
