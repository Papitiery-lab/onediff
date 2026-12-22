import heroesData from "./data/heroes.json";

/** Heroes of the Storm heroes, read from heroes-talents (MIT), built by scripts/hots-data.mjs. Text is the game's English. */
export type Ability = { name: string; text: string; key: string | null; cd: number | null; mana: number | null; kind: string; icon?: string | null };
export type Talent = { name: string; text: string; key: string; cd: number | null; icon?: string | null };
export type Hero = {
  slug: string;
  name: string;
  /** Blizzard's class: Warrior, Assassin, Support, Specialist, Multiclass. */
  role: string;
  /** The competitive role: Tank, Bruiser, Ranged Assassin, Melee Assassin, Healer, Support. */
  sub: string;
  melee: boolean;
  released: string;
  abilities: Ability[];
  talents: { level: number; list: Talent[] }[];
};

export const HEROES = heroesData as Hero[];

/** The six roles players draft by, in the order of a draft: tanks first. Keys of Hots.subs. */
export const SUBS = ["Tank", "Bruiser", "Healer", "Support", "Ranged Assassin", "Melee Assassin"] as const;
export type Sub = (typeof SUBS)[number];
export const SUB_KEY: Record<Sub, string> = {
  Tank: "tank",
  Bruiser: "bruiser",
  Healer: "healer",
  Support: "support",
  "Ranged Assassin": "rangedAssassin",
  "Melee Assassin": "meleeAssassin",
};
export const SUB_TEXT: Record<Sub, string> = {
  Tank: "text-info-text",
  Bruiser: "text-mustard-text",
  Healer: "text-success",
  Support: "text-teal-text",
  "Ranged Assassin": "text-danger",
  "Melee Assassin": "text-pink",
};

export const isSub = (s: string | undefined): s is Sub => SUBS.includes(s as Sub);
export const heroBySlug = (slug: string) => HEROES.find((h) => h.slug === slug);
export const heroesOf = (sub?: Sub) => (sub ? HEROES.filter((h) => h.sub === sub) : HEROES);
/** 48 px WebP of an ability or talent icon (built by scripts/hots-data.mjs). */
export const iconUrl = (icon: string) => `/hots/icons/${icon.replace(/\.png$/, "")}.webp`;
export const heroPortrait = (slug: string) => `/hots/heroes/${slug}.png`;

/** Lower-case letters and digits only, so "Kel'Thuzad", "kelthuzad" and "kel thuzad" all match. */
export const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Heroes whose name contains what was typed. */
export function searchHeroes(q: string, sub?: Sub): Hero[] {
  const f = fold(q);
  return heroesOf(sub).filter((h) => !f || fold(h.name).includes(f));
}

/** The heroes' tags in the data are a game's text: "Active" and "Passive" become short key labels. */
export const keyLabel = (k: string | null) => (k === "Passive" ? "·" : k === "Active" ? "⚡" : k === "Heroic" ? "R" : k === "Trait" ? "D" : k);

/** Tips distilled from creators' videos (built by scripts/hots-savoir.mjs). French text; ids are YouTube video ids. */
import savoirData from "./data/savoir.json";
export type SavoirLine = { t: string; v: string[]; sub?: boolean; en?: string };
export type SavoirHero = { note: string | null; lines: SavoirLine[]; counters: SavoirLine[] };
export const SAVOIR = savoirData as unknown as { heroes: Record<string, SavoirHero>; maps: Record<string, { lines: SavoirLine[] }>; tips: SavoirLine[]; videos: Record<string, string | null> };
/** A line to re-check: it comes from a test patch, a dated patch, or a partial / uncertain source. */
export const isUncertain = (t: string) => /PTR|patch|partiel|incertain|expérimental/i.test(t);
