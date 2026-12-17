import VIDEO_DATA from "@/games/aoe4/data/video-insights.json";
import DUPLICATES from "./duplicates.json";
import { CIV_ALIASES, tagTip, titleOf, unitsInText, type Age, type Theme, type Tip, type TipSource } from "./tags";

export { UNIT_FAMILIES } from "./tags";
export type { Age, Theme, Tip } from "./tags";

type Video = { id: string; url: string; title: string; channel?: string };

const DATA = VIDEO_DATA as unknown as { insights: TipSource[]; videos: Video[] };

/**
 * Tips that say the same thing as another one (several creators, or one creator in several videos):
 * duplicate id → the tip kept, the fullest of the group. Checked by hand on 16/12/2026; when
 * video-insights.json is regenerated, re-run scripts/aoe4-audit/tips.audit.ts and review new pairs.
 */
const DUPLICATE_OF: Record<string, string> = DUPLICATES;

let cache: Tip[] | null = null;
/** Every content creator's tip without duplicates, sorted once per server (a few milliseconds). */
export function allTips(): Tip[] {
  cache ??= DATA.insights.filter((t) => !(t.id in DUPLICATE_OF)).map(tagTip);
  return cache;
}

/**
 * Tips about one unit, for its encyclopedia sheet: those of its family ("Lanciers et piquiers"),
 * the ones naming the unit itself first. `names` are its French and English names.
 */
export function tipsForUnit(names: string[], max = 6): Tip[] {
  const families = unitsInText(names.join(" "));
  if (!families.length) return [];
  const esc = names.filter(Boolean).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const named = new RegExp(`(^|[^\\p{L}])(${esc.join("|")})`, "iu");
  return allTips()
    .filter((t) => t.units.some((u) => families.includes(u)))
    .map((t) => ({ t, score: (named.test(t.fr) || named.test(t.en) ? 2 : 0) + (t.units.length === 1 ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.t);
}

/** Tips for playing a civilization, and tips for facing it. */
export function tipsForCiv(slug: string): { played: Tip[]; faced: Tip[] } {
  const tips = allTips();
  return { played: tips.filter((t) => t.civs.includes(slug)), faced: tips.filter((t) => t.vs.includes(slug) && !t.civs.includes(slug)) };
}

/**
 * A civilization against each opponent: the tips of that matchup, then the tips that beat the
 * opponent whatever you play. Only opponents with at least one tip, the busiest first.
 */
export function civMatchupTips(slug: string): { civ: string; withMe: Tip[]; general: Tip[] }[] {
  const tips = allTips();
  const opponents = new Set(tips.flatMap((t) => t.vs));
  opponents.delete(slug);
  return [...opponents]
    .map((civ) => ({
      civ,
      withMe: tips.filter((t) => t.civs.includes(slug) && t.vs.includes(civ)),
      general: tips.filter((t) => !t.civs.length && t.vs.includes(civ)),
    }))
    .filter((m) => m.withMe.length + m.general.length > 0)
    .sort((a, b) => b.withMe.length - a.withMe.length || b.general.length - a.general.length);
}

/** Tips that hold for every civilization ("Les bases"). */
export const generalTips = (): Tip[] => allTips().filter((t) => !t.civs.length && !t.vs.length);

/** The videos most of a civilization's tips come from, best first. */
export function civVideos(slug: string, max = 6): { id: string; url: string; channel: string; tips: number }[] {
  const count = new Map<string, number>();
  for (const t of allTips()) if (t.civs.includes(slug)) count.set(t.video, (count.get(t.video) ?? 0) + 1);
  const byId = new Map(DATA.videos.map((v) => [v.id, v]));
  return [...count.entries()]
    .filter(([id, n]) => n >= 2 && byId.has(id))
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([id, n]) => ({ id, url: byId.get(id)!.url, channel: (byId.get(id)!.channel ?? "").replace(/_/g, " "), tips: n }));
}

/** What a page sends to the browser for one tip: title and body split, in the visitor's language. */
export type TipView = { id: string; title: string; body: string; link: string; ages: Age[]; units: string[]; vs: string[]; themes: Theme[]; by: string[] };

/**
 * On a civilization's own page, "Jeanne d'Arc : ouverture cerfs" reads "Ouverture cerfs", and
 * "Jeanne d'Arc contre Anglais : …" reads "Contre Anglais : …": the page already names the civ.
 */
function withoutCiv(title: string, civ?: string): string {
  if (!civ || !CIV_ALIASES[civ]) return title;
  const m = title.match(new RegExp(`^(?:les?\\s+|la\\s+|l['’]|the\\s+)?(?:${CIV_ALIASES[civ]})(?:\\s*:\\s*|\\s+(?=contre|vs|face|against))`, "iu"));
  if (!m) return title;
  const rest = title.slice(m[0].length);
  return rest ? rest[0].toLocaleUpperCase() + rest.slice(1) : title;
}

export function tipView(t: Tip, lang: "fr" | "en", civ?: string): TipView {
  const text = lang === "en" ? t.en : t.fr;
  const title = withoutCiv(titleOf(text).replace(/[.!?]$/u, ""), civ);
  const body = text.slice(titleOf(text).length).trim();
  return { id: t.id, title, body, link: t.link, ages: t.ages, units: t.units, vs: t.vs, themes: t.themes, by: t.civs };
}

export const THEMES: Theme[] = ["economy", "build", "army", "pressure", "defense", "map", "siege", "mistake"];
export const AGES: Age[] = [1, 2, 3, 4];
