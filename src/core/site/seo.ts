import type { Metadata } from "next";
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
export async function seoPage(key: SeoKey, path: string): Promise<Metadata> {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Seo")]);
  return seoMetadata({ path, locale, title: t(`${key}.title`), description: t(`${key}.description`), absoluteTitle: key === "home" });
}
