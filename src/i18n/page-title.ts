import { getTranslations } from "next-intl/server";

type Key = "lolPatches" | "progress" | "simulator" | "bestGames" | "production" | "matchups" | "techTree" | "me";

/** `generateMetadata` for a page whose tab title is in the "PageTitles" messages (the language of the URL). */
export const pageTitle =
  (key: Key, extra: { robots?: { index: boolean } } = {}) =>
  async ({ params }: { params: Promise<{ locale: string }> }) => {
    const { locale } = await params;
    const lang = locale === "en" ? "en" : "fr";
    const t = await getTranslations({ locale: lang, namespace: "PageTitles" });
    return { title: t(key), ...extra };
  };
