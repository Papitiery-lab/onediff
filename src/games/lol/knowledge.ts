import knowledge from "@/core/knowledge/lol.json";
import tips from "@/core/tips/lol.json";
import type { Tip } from "@/core/tips/types";

/** One lesson read in a creator's video and reworded (knowledge/raw/lol on the savoir-videos branch). Opinions, never measures. */
export type Knowledge = {
  id: string;
  video: string;
  channel: string;
  kind: "tip" | "reflex" | "build" | "counter" | "plan";
  title: string;
  /** English title (the steps stay in French: they are hidden on the English site). */
  titleEn: string;
  context: string;
  steps: string[];
  fr: string;
  en: string;
  tags: string[];
  level: "low" | "mid" | "high";
};

const ALL = knowledge as Knowledge[];

const flat = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** An entry the creator or the transcript left unsure: partial build, name that may be wrong. */
export const isUncertain = (k: Knowledge) => /partiel|incertain/i.test(`${k.context} ${k.fr} ${k.steps.join(" ")}`);

/** Entries that name a champion (by its display name or Data Dragon id) in the title, context, steps or tags. */
export function knowledgeFor(names: string[]): Knowledge[] {
  const keys = [...new Set(names.map(flat).filter(Boolean))];
  const hit = (k: Knowledge) => {
    const text = ` ${flat([k.title, k.context, k.fr, ...k.steps, ...k.tags].join(" "))} `;
    return keys.some((n) => (n.length >= 4 ? text.includes(n.replace(/ /g, "")) || text.includes(` ${n} `) : text.includes(` ${n} `)));
  };
  return ALL.filter(hit);
}

/** What creators say about the current meta or the tier list (their opinion, dated by the video). */
export function metaOpinions(limit = 6): Knowledge[] {
  const re = /tier list|tier|meilleurs? (choix|champions?)|m[ée]ta|\bop\b|trop fort|nerf|buff/i;
  return ALL.filter((k) => k.tags.some((t) => /^(meta|m[ée]ta|tier|tierlist)$/i.test(t)) || re.test(`${k.title} ${k.fr}`)).slice(0, limit);
}

/** A tip of the day, the same all day for everybody, from the tips learned in videos. */
export function tipOfTheDay(day: number): Tip {
  const list = tips as Tip[];
  return list[((day % list.length) + list.length) % list.length];
}

/** Today's tip (UTC day). */
export const tipToday = (): Tip => tipOfTheDay(Math.floor(Date.now() / 86_400_000));

/** The patch an entry says it was made on ("patch 26.24" in its context), as [26, 24], or null when the video gave none. */
export function patchOf(k: Knowledge): [number, number] | null {
  const m = /patch\s*(\d{2})\.(\d{1,2})/i.exec(k.context);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/** How many patches behind `current` ("16.24" or "26.24") an entry is; null when unknown. A season change counts as 12. */
export function patchesBehind(k: Knowledge, current: string): number | null {
  const p = patchOf(k);
  const c = /^(\d{2})\.(\d{1,2})/.exec(current.replace(/^1(\d)\./, "2$1."));
  if (!p || !c) return null;
  return (Number(c[1]) - p[0]) * 24 + (Number(c[2]) - p[1]);
}
