// What a LoL video is about, judged from its title, so the page can filter: tier lists, guides, patches, pro play.

export const TOPICS = ["tierlist", "guide", "patch", "esport"] as const;
export type Topic = (typeof TOPICS)[number];
export const isTopic = (v: unknown): v is Topic => typeof v === "string" && (TOPICS as readonly string[]).includes(v);

const PATTERNS: Record<Topic, RegExp> = {
  tierlist: /tier[\s-]?list|\bmeta\b|\bméta\b|classement|\bbest (?:champions?|picks?|junglers?|supports?|adcs?|mids?|tops?)\b|meilleurs? (?:champions?|picks?)|\bop (?:champions?|picks?)\b/i,
  guide: /\bguide\b|how to|\bcomment\b|\bbuilds?\b|\brunes?\b|\bclimb|\bcoach(?:ing)?\b|\btips?\b|\bconseils?\b|\btutorial\b|\bmasterclass\b|\bfundamentals?\b|\bmacro\b|\bwaves?\b|\belo\b|\branked\b/i,
  patch: /\bpatch\b|patch notes|\bnerfs?\b|\bbuffs?\b|\bmise à jour\b/i,
  esport: /\b(?:lec|lck|lpl|lcs|lcp|cblol|worlds?|msi|first stand|esports?|e-sport|playoffs?|finals?|highlights?|demacia)\b|\bvs\.?\b|\bgame \d\b/i,
};

/** Every topic a title matches. */
export const topicsOf = (title: string): Topic[] => TOPICS.filter((t) => PATTERNS[t].test(title));
