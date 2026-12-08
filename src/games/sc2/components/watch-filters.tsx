import { getTranslations } from "next-intl/server";
import { isCategory } from "@/core/youtube/categories";
import { CategoryFilter } from "@/components/common/category-filter";
import { Link } from "@/i18n/navigation";
import { RaceMark } from "@/games/sc2/components/marks";
import { isSc2Race, SC2_RACES, type Sc2Race } from "@/games/sc2/data/units";
import { cn } from "@/lib/utils";

export type WatchFilter = { race?: string; langue?: string; tier?: string; categorie?: string };
export const parseWatchFilter = (sp: WatchFilter) => ({
  race: isSc2Race(sp.race) ? (sp.race as Sc2Race) : undefined,
  lang: sp.langue === "fr" || sp.langue === "en" ? sp.langue : undefined,
  tier: sp.tier === "1",
  category: isCategory(sp.categorie) ? sp.categorie : undefined,
});

const chip = (on: boolean) =>
  cn(
    "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition-colors",
    on ? "border-info bg-info-surface font-semibold text-info-text" : "border-border text-muted-foreground hover:border-info/60 hover:text-foreground",
  );

/** "En direct | Vidéos" at the top of the two Regarder pages. */
export async function WatchTabs({ current }: { current: "live" | "videos" }) {
  const t = await getTranslations("Sc2");
  return (
    <nav className="flex flex-wrap gap-2" aria-label={t("watchTitle")}>
      <Link href="/sc2/regarder" className={chip(current === "live")}>{t("tabLive")}</Link>
      <Link href="/sc2/videos" className={chip(current === "videos")}>{t("tabVideos")}</Link>
    </nav>
  );
}

/** Race and language chips (and, for videos, a tier list toggle). Links keep the other filters. */
export async function WatchFilters({ path, filter, withTier = false }: { path: string; filter: ReturnType<typeof parseWatchFilter>; withTier?: boolean }) {
  const t = await getTranslations("Sc2");
  const href = (next: Partial<{ race: string | undefined; lang: string | undefined; tier: boolean }>) => {
    const v = { race: filter.race, lang: filter.lang, tier: filter.tier, ...next };
    const q = new URLSearchParams();
    if (v.race) q.set("race", v.race);
    if (v.lang) q.set("langue", v.lang);
    if (v.tier) q.set("tier", "1");
    if (withTier && filter.category) q.set("categorie", filter.category);
    return q.size ? `${path}?${q}` : path;
  };
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <nav aria-label={t("race")} className="flex flex-wrap gap-2">
        <Link href={href({ race: undefined })} scroll={false} className={chip(!filter.race)}>{t("allRaces")}</Link>
        {SC2_RACES.map((r) => (
          <Link key={r} href={href({ race: r })} scroll={false} className={chip(filter.race === r)} aria-current={filter.race === r ? "page" : undefined}>
            <RaceMark race={r} label="" className="size-5" /> {t(`races.${r}`)}
          </Link>
        ))}
      </nav>
      <nav aria-label={t("language")} className="flex flex-wrap gap-2">
        {[undefined, "fr", "en"].map((l) => (
          <Link key={l ?? "all"} href={href({ lang: l })} scroll={false} className={chip(filter.lang === l)}>
            {l === "fr" ? "Français" : l === "en" ? "English" : t("allLanguages")}
          </Link>
        ))}
        {withTier && (
          <Link href={href({ tier: !filter.tier })} scroll={false} aria-pressed={filter.tier} className={chip(filter.tier)}>
            {t("tierListOnly")}
          </Link>
        )}
      </nav>
      {withTier && (
        <div className="w-full">
          <CategoryFilter path={path} keep={{ race: filter.race, langue: filter.lang, tier: filter.tier ? "1" : undefined }} current={filter.category} />
        </div>
      )}
    </div>
  );
}
