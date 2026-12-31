import type { Metadata } from "next";
import { isPausedGame } from "@/core/site/features";
import { getLocale, getTranslations } from "next-intl/server";

/**
 * Search-engine metadata of a page: its own title and description, the canonical address,
 * and the French and English versions of the same page (hreflang).
 *
 * `path` is the French address without the locale (e.g. "/aoe4/builds"); the English one is /en + path.
 * Relative URLs are made absolute by metadataBase (see [locale]/layout.tsx).
 */
export function seoAlternates(path: string, locale: string): Metadata["alternates"] {
  const fr = path || "/";
  const en = `/en${path}`;
  return { canonical: locale === "en" ? en : fr, languages: { fr, en, "x-default": fr } };
}

export function seoMetadata({
  path,
  locale,
  title,
  description,
  noindex = false,
  absoluteTitle = false,
}: {
  path: string;
  locale: string;
  title: string;
  description: string;
  noindex?: boolean;
  /** The home page's title already names the site: no " · 1DIFF" after it. */
  absoluteTitle?: boolean;
}): Metadata {
  const alternates = seoAlternates(path, locale);
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates,
    // The page's openGraph replaces the layout's, so it repeats siteName and type.
    openGraph: {
      siteName: "1DIFF",
      type: "website",
      title: absoluteTitle ? title : `${title} · 1DIFF`,
      description,
      url: alternates?.canonical as string,
      locale: locale === "en" ? "en_US" : "fr_FR",
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

type SeoKey =
  | "home"
  | "aoe4"
  | "builds"
  | "civs"
  | "boards"
  | "encyclopedia"
  | "aoe4Basics"
  | "tools"
  | "videos"
  | "esport"
  | "lol"
  | "lolChampions"
  | "lolTierList"
  | "lolEsport"
  | "lolVideos"
  | "wowVideos"
  | "hotsVideos"
  | "followedChannels"
  | "pokemonVideos"
  | "sc2"
  | "tft"
  | "hots"
  | "dow4"
  | "dow4Encyclopedia"
  | "dow4TierLists"
  | "dow4Guides"
  | "dow4Videos"
  | "wow"
  | "patches";

/** Metadata of a page whose title and description live in the "Seo" messages (FR and EN). */
/** The games on the home page's title, in order, with their short names: built from the games that are not paused, never typed by hand. */
const HOME_GAMES: [id: string, name: string][] = [
  ["aoe4", "AoE IV"],
  ["dow4", "DoW IV"],
  ["sc2", "StarCraft II"],
  ["pokemon-champions", "Pokémon"],
  ["hots", "HotS"],
  ["lol", "LoL"],
  ["tft", "TFT"],
  ["wow", "WoW"],
];
export const activeHomeGames = () => HOME_GAMES.filter(([id]) => !isPausedGame(id)).map(([, name]) => name);

const list = (names: string[], lang: string) => new Intl.ListFormat(lang, { style: "narrow", type: "conjunction" }).format(names);

export async function seoPage(key: SeoKey, path: string): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  if (key === "home") {
    const games = activeHomeGames();
    return seoMetadata({ path, locale, title: t("home.title", { games: list(games, locale) }), description: t("home.description", { others: list(games.slice(1), locale) }), absoluteTitle: true });
  }
  return seoMetadata({ path, locale, title: t(`${key}.title`), description: t(`${key}.description`), absoluteTitle: false });
}

const FOREVER_BLURB = {
  fr: "classements de raid, guides de boss, hôtel des ventes et conseils de WoW Forever",
  en: "raid rankings, boss guides, auction house and tips for WoW Forever",
};

const GAME_BLURB: Record<string, { fr: string; en: string }> = {
  aoe4: { fr: "stats, analyses et outils pour progresser sur Age of Empires IV", en: "stats, analysis and tools to improve at Age of Empires IV" },
  dow4: { fr: "unités, tier lists et guides de Dawn of War IV", en: "Dawn of War IV units, tier lists and guides" },
  sc2: { fr: "ladder, joueurs, unités et e-sport de StarCraft II", en: "StarCraft II ladder, players, units and esports" },
  hots: { fr: "héros, talents, cartes et e-sport de Heroes of the Storm", en: "Heroes of the Storm heroes, talents, maps and esports" },
  "pokemon-champions": { fr: "méta, équipes et outils de Pokémon Champions", en: "Pokémon Champions meta, teams and tools" },
  wow: { fr: "Mythique+, PvP, guides et e-sport de World of Warcraft", en: "World of Warcraft Mythic+, PvP, guides and esports" },
  lol: { fr: "champions, objets, tier lists et e-sport de League of Legends", en: "League of Legends champions, items, tier lists and esports" },
  tft: { fr: "champions, traits et objets de Teamfight Tactics", en: "Teamfight Tactics champions, traits and items" },
};

/**
 * For pages that only set a title: adds the canonical address, the French and English versions, and a description of
 * its own (the title plus what the game's section holds) instead of the one every page shared (audit 16/12).
 */
export async function autoSeo(path: string, title: string): Promise<Metadata> {
  const locale = await getLocale();
  const lang = locale === "en" ? "en" : "fr";
  const blurb = (path.startsWith("/wow/forever") ? FOREVER_BLURB : GAME_BLURB[path.split("/")[1]])?.[lang];
  const tail = lang === "en" ? "Free, no ads, on 1DIFF." : "Gratuit, sans pub, sur 1DIFF.";
  const base = blurb ? `${title.slice(0, 60)} : ${blurb}. ${tail}` : `${title.slice(0, 80)}. ${tail}`;
  return seoMetadata({ path, locale, title, description: base.length > 155 ? `${base.slice(0, 152).trimEnd()}…` : base });
}
