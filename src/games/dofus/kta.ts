import data from "./data/kta.json";

/** One game: the classes of each side (none when the team never told), the winner (0 for a draw) and the fighters left. */
export type KtaGame = { map: string; a: string[]; b: string[]; w: 0 | 1 | 2; left: number };
export type KtaMatch = { round: string; a: number; b: number; sa: number; sb: number; games: KtaGame[] };
export type KtaStage = { id: number; name: string; standings: { team: number; rank: number; points: number }[]; matches: KtaMatch[] };
export type KtaTournament = {
  id: number; slug: string; name: string; season: string; from: string; to: string; partner: boolean;
  dates: { stage: string; name: string; when: string }[];
  teams: { id: number; name: string; players: string[] }[];
  stages: KtaStage[];
};

/** The KTA tournaments, taken from their public pages by scripts/dofus-kta.mjs with their consent. */
export const KTA = data as unknown as { at: string; tournaments: KtaTournament[] };
export const KTA_URL = "https://ktarena.com";
export const ktaUrl = (t: Pick<KtaTournament, "id" | "slug">, lang: string) => `${KTA_URL}/${lang === "en" ? "en" : "fr"}/${t.id}-${t.slug}`;
/** Our address says the full name, year included: "263-dofus-cup-2026". The number alone finds the tournament. */
export const ktaHref = (t: Pick<KtaTournament, "id" | "name">) => `/dofus/esport/${t.id}-${t.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

export const status = (t: Pick<KtaTournament, "from" | "to">, today: string): "next" | "live" | "over" => (today < t.from ? "next" : today > t.to ? "over" : "live");

const sides = (list: KtaTournament[]) => list.flatMap((t) => t.stages.flatMap((s) => s.matches.flatMap((m) => m.games.flatMap((g) => [{ cls: g.a, won: g.w === 1, draw: !g.w }, { cls: g.b, won: g.w === 2, draw: !g.w }])))).filter((x) => x.cls.length);
type Tally = { picks: number; wins: number; decided: number };
const add = (map: Map<string, Tally>, key: string, x: { won: boolean; draw: boolean }) => {
  const v = map.get(key) ?? { picks: 0, wins: 0, decided: 0 };
  map.set(key, { picks: v.picks + 1, wins: v.wins + (x.won ? 1 : 0), decided: v.decided + (x.draw ? 0 : 1) });
};
const rate = (v: Tally) => (v.decided ? Math.round((v.wins / v.decided) * 100) : 0);

/** How often each class is played, and how often its team wins. `teams` counts one team in one game. */
export function classMeta(list: KtaTournament[]) {
  const all = sides(list);
  const map = new Map<string, Tally>();
  for (const x of all) for (const c of new Set(x.cls)) add(map, c, x);
  return { teams: all.length, classes: [...map].map(([slug, v]) => ({ slug, ...v, share: Math.round((v.picks / all.length) * 100), rate: rate(v) })).sort((a, b) => b.picks - a.picks) };
}

/** The teams of three seen at least `min` times, the most played first. */
export function topTrios(list: KtaTournament[], min: number) {
  const map = new Map<string, Tally>();
  for (const x of sides(list)) if (x.cls.length === 3) add(map, [...x.cls].sort().join(), x);
  return [...map].filter(([, v]) => v.picks >= min).map(([k, v]) => ({ classes: k.split(","), ...v, rate: rate(v) })).sort((a, b) => b.picks - a.picks || b.rate - a.rate);
}

/**
 * The first three teams: read on the final when there is one, else on the standings of the only stage.
 * A bracket that stops before a final (a qualifier) has no order: its last winners all come with rank 0.
 */
export function podium(t: KtaTournament): { rank: number; team: KtaTournament["teams"][number] | undefined }[] {
  const last = t.stages.at(-1);
  if (!last) return [];
  const of = (id: number, rank: number) => ({ rank, team: t.teams.find((x) => x.id === id) });
  if (last.standings.length) return [...last.standings].sort((a, b) => a.rank - b.rank).slice(0, 3).map((s) => of(s.team, s.rank));
  const won = (m: KtaMatch) => (m.sa > m.sb ? m.a : m.b);
  const lost = (m: KtaMatch) => (m.sa > m.sb ? m.b : m.a);
  const rounds = [...new Set(last.matches.map((m) => m.round))];
  const final = last.matches.find((m) => m.round === "F");
  if (!final) return last.matches.filter((m) => m.round === rounds[0]).map((m) => of(won(m), 0));
  return [of(won(final), 1), of(lost(final), 2), ...last.matches.filter((m) => m.round === rounds[1]).map((m) => of(lost(m), 3))];
}

/** The calendar without registrations, nor the few lines the source dates outside the tournament. */
export const inOrder = (t: KtaTournament) => t.dates.filter((d) => {
  const m = d.when.match(/^(\d\d)\/(\d\d) /);
  if (!m) return false;
  return [t.from.slice(0, 4), t.to.slice(0, 4)].some((y) => { const at = `${y}-${m[2]}-${m[1]}`; return at >= t.from && at <= t.to; });
});

/** "du 11/01 au 19/01", as the source writes it. */
export const registration = (t: KtaTournament) => t.dates.find((d) => d.when.startsWith("du "))?.when;

export function dateRange(from: string, to: string, lang: string) {
  const f = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return f.formatRange(new Date(from), new Date(to));
}
