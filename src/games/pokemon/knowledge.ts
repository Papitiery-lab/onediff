import knowledge from "@/core/knowledge/pokemon.json";

/**
 * One lesson read in a creator's video (Regulation M-D, December 2026) and reworded: sets, team plans, counters,
 * reflexes, tips. Opinions, never measures. Only doubles lessons are kept (the 3v3 single battles are left out, as
 * the site is VGC doubles only). The creator's name is never shown, the video link is.
 */
export type Knowledge = {
  id: string;
  video: string;
  channel: string;
  kind: "tip" | "reflex" | "build" | "counter" | "plan";
  title: string;
  context: string;
  steps: string[];
  fr: string;
  en: string;
  tags: string[];
  level: "low" | "mid" | "high";
  /** ISO date of the video, when it says so. */
  date?: string;
};

const ALL = knowledge as Knowledge[];

const flat = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** An entry the creator or the transcript left unsure: partial set, name that may be wrong. */
export const isUncertain = (k: Knowledge) => /partiel|incertain/i.test(`${k.context} ${k.fr} ${k.steps.join(" ")}`);

/** Entries that name a Pokémon (French or English name) in the title, steps, summary or tags, whole words only. */
export function knowledgeFor(names: string[]): Knowledge[] {
  const keys = [...new Set(names.map(flat).filter((n) => n.length >= 3))];
  if (keys.length === 0) return [];
  const hit = (k: Knowledge) => {
    const text = ` ${flat([k.title, k.fr, ...k.steps, ...k.tags].join(" "))} `;
    return keys.some((n) => text.includes(` ${n} `));
  };
  return ALL.filter(hit);
}

export const ALL_KNOWLEDGE = ALL;
