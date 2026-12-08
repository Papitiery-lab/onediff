import { getTranslations } from "next-intl/server";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { CATEGORIES, type Category } from "@/core/youtube/categories";

/** The "type of video" row of a video page: all, competition, replay, analysis, guide, meta, news. `keep` = the other filters to carry over. */
export async function CategoryFilter({ path, keep, current }: { path: string; keep: Record<string, string | undefined>; current?: Category }) {
  const t = await getTranslations("VideoCategories");
  return (
    <FilterLinks
      label={t("categoryFilter")}
      current={current ?? "all"}
      items={[
        { value: "all", label: t("category.all"), href: withParams(path, keep, { categorie: undefined }) },
        ...CATEGORIES.map((c) => ({ value: c, label: t(`category.${c}`), href: withParams(path, keep, { categorie: c }) })),
      ]}
    />
  );
}
