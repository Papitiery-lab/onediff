import { getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";

type Key = "lolPatches" | "progress" | "simulator" | "bestGames" | "production" | "matchups" | "techTree" | "me" | "hotkeys" | "quiz" | "draft" | "learn" | "civMatch" | "paths" | "buildEditor" | "tournament" | "buildFavorites" | "myWeek";

/** `generateMetadata` for a page whose tab title is in the "PageTitles" messages (the language of the URL). */
export const pageTitle =
  (key: Key, extra: { robots?: { index: boolean }; path?: string } = {}) =>
  async ({ params }: { params: Promise<{ locale: string }> }) => {
    const { locale } = await params;
    const lang = locale === "en" ? "en" : "fr";
    const t = await getTranslations({ locale: lang, namespace: "PageTitles" });
    const { path, ...rest } = extra;
    // With a path the page also gets its canonical address, both languages and a description (audit 16/12).
    if (path) {
      const title = t(key);
      return seoMetadata({ path, locale: lang, title, description: `${title.slice(0, 80)}. ${lang === "en" ? "Free, no ads, on 1DIFF." : "Gratuit, sans pub, sur 1DIFF."}` });
    }
    return { title: t(key), ...rest };
  };
