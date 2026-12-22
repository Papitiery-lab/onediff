import RAW from "./tips.json";
import { FACTIONS, type FactionId } from "../data";

/**
 * Dawn of War IV tips drawn from creators' videos and checked against their subtitles (branch
 * savoir-videos, rebuilt with scripts/video-tips-pack.mjs). The creators are never named: the
 * page links to the video, nothing more. Read on the server only (the file is large).
 */
export type TipKind = "build" | "plan" | "counter" | "tip" | "reflex";
export type Phase = "early" | "mid" | "late";
type Raw = { id: string; video: string; kind: TipKind; title: string; context: string; steps: string[]; fr: string; en: string; tags: string[]; level: string };
export type DowTip = {
  id: string;
  kind: TipKind;
  title: string;
  fr: string;
  en: string;
  /** Steps of a build, written in French only. */
  steps: string[];
  link: string;
  /** Factions the tip is about playing (empty: any faction). */
  played: FactionId[];
  /** Factions the tip is about facing. */
  vs: FactionId[];
  phases: Phase[];
};

export const KINDS: TipKind[] = ["build", "plan", "counter", "tip", "reflex"];
export const PHASES: Phase[] = ["early", "mid", "late"];
export type Scope = FactionId | "general";

const FACTION_RE: [FactionId, RegExp][] = [
  ["sm", /space ?marines?|marines?\b/i],
  ["ork", /\borks?\b/i],
  ["nec", /n[ée]crons?/i],
  ["adm", /mechanicus|admech/i],
];
const TAG_FACTION: Record<string, FactionId> = { "space-marines": "sm", spacemarines: "sm", "space marines": "sm", orks: "ork", necrons: "nec", "adeptus-mechanicus": "adm", "adeptus mechanicus": "adm", admech: "adm" };
const factionsIn = (s: string): FactionId[] => FACTION_RE.filter(([, re]) => re.test(s)).map(([f]) => f);

/** Which factions a tip is about, read from the context ("Space Marines contre Orks, début de partie"). */
export function classify(r: Pick<Raw, "context" | "tags">): { played: FactionId[]; vs: FactionId[]; phases: Phase[] } {
  const [left, ...rest] = r.context.split(/\b(?:contre|vs\.?|face (?:à|aux?)|against)\b/i);
  let played = factionsIn(left);
  const vs = factionsIn(rest.join(" "));
  if (!played.length) played = [...new Set(r.tags.map((t) => TAG_FACTION[t.toLowerCase()]).filter(Boolean))];
  if (!vs.length && r.tags.some((t) => t.startsWith("contre-"))) vs.push(...factionsIn(r.tags.filter((t) => t.startsWith("contre-")).join(" ")));
  const phases: Phase[] = [];
  if (/d[ée]but|ouverture|d[ée]part/i.test(r.context)) phases.push("early");
  if (/milieu/i.test(r.context)) phases.push("mid");
  if (/fin de partie|\btard\b|\bfin\b/i.test(r.context)) phases.push("late");
  return { played, vs, phases };
}

let cache: DowTip[] | null = null;
export function allTips(): DowTip[] {
  cache ??= (RAW as Raw[]).map((r) => ({
    id: r.id,
    kind: r.kind,
    title: r.title,
    fr: r.fr,
    en: r.en,
    steps: r.steps,
    link: `https://www.youtube.com/watch?v=${r.video}`,
    ...classify(r),
  }));
  return cache;
}

export const isGeneral = (t: DowTip) => !t.played.length && !t.vs.length;
const phaseRank = (t: DowTip) => (t.phases.length ? PHASES.indexOf(t.phases[0]) : 3);

/** What a page shows for one scope: the tips for playing a faction, and the ones for facing it. */
export function tipsFor(scope: Scope): { play: DowTip[]; face: DowTip[] } {
  const all = allTips();
  const byPhase = (a: DowTip, b: DowTip) => phaseRank(a) - phaseRank(b);
  if (scope === "general") return { play: all.filter(isGeneral).sort(byPhase), face: [] };
  return {
    play: all.filter((t) => t.played.includes(scope)).sort(byPhase),
    face: all.filter((t) => t.vs.includes(scope) && !t.played.includes(scope)).sort(byPhase),
  };
}

/** Number of tips per scope (playing + facing), for the filter chips. */
export function tipCounts(): Record<Scope, number> {
  const out = { general: allTips().filter(isGeneral).length } as Record<Scope, number>;
  for (const f of FACTIONS) {
    const { play, face } = tipsFor(f.id);
    out[f.id] = play.length + face.length;
  }
  return out;
}

export const scopeOf = (v: string | undefined): Scope => (FACTIONS.some((f) => f.id === v) ? (v as FactionId) : "general");
export const kindOf = (v: string | undefined): TipKind | undefined => KINDS.find((k) => k === v);
