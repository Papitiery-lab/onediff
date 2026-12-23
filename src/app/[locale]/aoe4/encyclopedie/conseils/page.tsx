import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { generalTips, tipView } from "@/games/aoe4/tips";
import { tipLabels } from "@/games/aoe4/tips/labels";
import { TipsBrowser } from "@/games/aoe4/components/tips-browser";

export const generateMetadata = () => seoPage("aoe4Basics", "/aoe4/encyclopedie/conseils");

/** A first batch that shows every age (6 tips each): the rest comes on demand with "Show more" (the page weighed 1.4 MB). */
function firstTips<T extends { ages: number[] }>(all: T[]): T[] {
  const taken = new Map<number, number>();
  return all.filter((t) => {
    const k = t.ages[0] ?? 0;
    const n = taken.get(k) ?? 0;
    if (n >= 6) return false;
    taken.set(k, n + 1);
    return true;
  });
}

/**
 * "Les bases" (Martin, 16/12): the creators' tips that hold for every civilization, grouped by
 * theme, age or unit. The step before the civilization pages, reached from the encyclopedia,
 * every civilization page and the "à travailler" points of the progress and game pages.
 */
export default async function BasicsPage() {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Basics");
  const tips = generalTips();
  const labels = await tipLabels(lang);
  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <h1>{t("title")}</h1>
        <p className="max-w-3xl leading-relaxed">{t("intro", { n: tips.length })}</p>
        <p className="text-sm text-muted-foreground">
          {t("civsHint")}{" "}
          <Link href="/aoe4/encyclopedie#civilisations" className="text-brand-text hover:underline">
            {t("civsLink")}
          </Link>
        </p>
      </header>
      <TipsBrowser
        tips={firstTips(tips.map((x) => tipView(x, lang)))}
        modes={["theme", "age", "unit"]}
        labels={labels}
        lazy={{ url: `/api/aoe4/civ-tips?${new URLSearchParams({ part: "general", lang })}`, total: tips.length }}
      />
    </article>
  );
}
