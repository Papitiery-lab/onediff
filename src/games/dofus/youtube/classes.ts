import type { Video } from "@/games/aoe4/youtube/feed";

/** Class slugs and the words that name them in a title (French and English, with and without accents). */
const WORDS: Record<string, string> = {
  feca: "f[ée]ca", osamodas: "osamodas", enutrof: "enutrof", sram: "sram", xelor: "x[ée]lor", ecaflip: "[ée]caflip", eniripsa: "eniripsa", iop: "iop", cra: "cr[âa]", sadida: "sadida",
  sacrieur: "sacrieur|sacrier", pandawa: "pandawa", roublard: "roublard|rogue", zobal: "zobal", steamer: "steamer", eliotrope: "[ée]liotrope", huppermage: "huppermage|hupper", ouginak: "ouginak",
  forgelance: "forgelance", bellaphone: "bellaphone",
};
const RE = Object.entries(WORDS).map(([slug, w]) => [slug, new RegExp(`(?<![\\p{L}\\p{N}])(?:${w})s?(?![\\p{L}\\p{N}])`, "iu")] as const);

/** The classes a video is about, read from its TITLE only: a description names too many things. No class named: none. */
export const classesOf = (v: Pick<Video, "title">): string[] => RE.filter(([, re]) => re.test(v.title)).map(([slug]) => slug);
export const isClassSlug = (s: unknown): s is string => typeof s === "string" && s in WORDS;
export const CLASS_SLUGS = Object.keys(WORDS);

/** Videos of the other games that share the class names (Dofus Touch, Dofus Retro, Wakfu) and are not Dofus. */
export const NOT_DOFUS = /wakfu|dofus\s*touch|r[ée]tro|dofus\s*r[ée]tro|waven/i;
