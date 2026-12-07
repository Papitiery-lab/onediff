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

// The role a guide is about (jungle, top, mid, bot, support), so the page can filter by role.
export const ROLES = ["jungle", "top", "mid", "adc", "support"] as const;
export type Role = (typeof ROLES)[number];
export const isRole = (v: unknown): v is Role => typeof v === "string" && (ROLES as readonly string[]).includes(v);

const ROLE_PATTERNS: Record<Role, RegExp> = {
  jungle: /\bjung(?:le|ler|lers|leur|leurs)?\b|\bjgl?\b/i,
  top: /\btop(?!\s?\d)(?:lane|laner)?\b/i,
  mid: /\bmid(?:lane|laner)?\b/i,
  adc: /\badc\b|\bbot(?:lane|laner)?\b|\bmarksman\b|\btireur\b/i,
  support: /\bsupp(?:ort|orts|o)?\b/i,
};

/** Every role a title names. */
export const rolesOf = (title: string): Role[] => ROLES.filter((r) => ROLE_PATTERNS[r].test(title));
