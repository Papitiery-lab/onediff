import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { latest, mostViewed, type Video } from "@/games/aoe4/youtube/feed";
import { CategoryFilter } from "@/components/common/category-filter";
import { isCategory } from "@/core/youtube/categories";
import { FORMATS, formatOf, isFormat } from "@/games/pokemon/youtube/format";
import { isRole, ROLES, rolesOf } from "@/games/lol/youtube/topics";
import { compact, shortDate, type Lang } from "@/i18n/format";

const LANGS = ["fr", "en"] as const;
const GRID = "grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-x-3 sm:gap-y-5 lg:grid-cols-4";
export type VideoSearch = { langue?: string; categorie?: string; role?: string; classe?: string; version?: string; contenu?: string; format?: string };
const VERSIONS = ["retail", "forever"] as const;
// WoW sections: Retail has pvp, mplus, raid; Forever has pvp, pve. "pve" on Retail means mplus or raid.
const MODES = { retail: ["pvp", "pve", "mplus", "raid"], forever: ["pvp", "pve"] } as const;

/**
 * The body of a game's video page: language and topic filters (and the role, for games that have roles),
 * the latest videos, then the most viewed ones. `ns` is the messages namespace ("GameVideos" for the generic one).
 */
export async function GameVideos({
  path,
  videos: load,
  searchParams,
  ns = "GameVideos",
  roles = false,
  versions = false,
  formats = false,
  classFilter,
}: {
  path: string;
  videos: () => Promise<Video[]>;
  searchParams: Promise<VideoSearch>;
  ns?: "GameVideos" | "LolVideos";
  roles?: boolean;
  /** Games with several versions (WoW: Retail / Forever) get a version row and a PvP / PvE row. */
  versions?: boolean;
  /** Pokémon: a Duo / Solo / VGC row, read from the titles. */
  formats?: boolean;
  /** Dofus: a class row, each video tagged by the classes its title names (a video naming none shows only under "All"). */
  classFilter?: { label: string; all: string; items: { value: string; label: string }[]; of: (v: Video) => string[] };
}) {
  const sp = await searchParams;
  const only = LANGS.find((l) => l === sp.langue);
  const category = isCategory(sp.categorie) ? sp.categorie : undefined;
  const version = versions ? VERSIONS.find((v) => v === sp.version) : undefined;
  const modeList: readonly string[] = MODES[version ?? "retail"];
  const format = formats && isFormat(sp.format) ? sp.format : undefined;
  const mode = versions && modeList.includes(sp.contenu ?? "") ? sp.contenu : undefined;
  const classe = classFilter?.items.some((c) => c.value === sp.classe) ? sp.classe : undefined;
  const role = roles && isRole(sp.role) ? sp.role : undefined;
  const [t, tc, lang] = await Promise.all([getTranslations(ns as "GameVideos"), getTranslations("VideoCategories"), getLocale() as Promise<Lang>]);
  const all = await load();
  const videos = all.filter(
    (v) =>
      (!only || v.lang === only) &&
      (!category || v.category === category) &&
      (!role || rolesOf(v.title).includes(role)) &&
      (!classe || classFilter?.of(v).includes(classe)) &&
      (!format || formatOf(v.title) === format) &&
      (!version || v.version === version) &&
      (!mode || v.groups?.includes(mode) || (mode === "pve" && !!v.groups?.some((g) => g === "mplus" || g === "raid"))),
  );
  const meta = (v: Video) =>
    [v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ");
  const newest = latest(all, 1)[0]?.published;
  const popular = newest ? mostViewed(videos, 8, Date.parse(newest)) : [];
  const keep = { langue: only, categorie: category, role, classe, version, contenu: mode, format };

  return (
    <>
      <div className="space-y-1">
        <FilterLinks
          label={t("langFilter")}
          current={only ?? "all"}
          items={[
            { value: "all", label: t("lang", { l: "all" }), href: withParams(path, keep, { langue: undefined }) },
            ...LANGS.map((l) => ({ value: l, label: t("lang", { l }), href: withParams(path, keep, { langue: l }) })),
          ]}
        />
        {versions && (
          <>
            <FilterLinks
              label={tc("versionFilter")}
              current={version ?? "all"}
              items={[
                { value: "all", label: tc("version.all"), href: withParams(path, keep, { version: undefined, contenu: undefined }) },
                ...VERSIONS.map((v) => ({ value: v, label: tc(`version.${v}`), href: withParams(path, keep, { version: v, contenu: undefined }) })),
              ]}
            />
            <FilterLinks
              label={tc("modeFilter")}
              current={mode ?? "all"}
              items={[
                { value: "all", label: tc("mode.all"), href: withParams(path, keep, { contenu: undefined }) },
                ...modeList.map((m) => ({ value: m, label: tc(`mode.${m as "pvp"}`), href: withParams(path, keep, { contenu: m }) })),
              ]}
            />
          </>
        )}
        {formats && (
          <FilterLinks
            label={tc("formatFilter")}
            current={format ?? "all"}
            items={[
              { value: "all", label: tc("format.all"), href: withParams(path, keep, { format: undefined }) },
              ...FORMATS.map((f) => ({ value: f, label: tc(`format.${f}`), href: withParams(path, keep, { format: f }) })),
            ]}
          />
        )}
        <CategoryFilter path={path} keep={keep} current={category} />
        {classFilter && (
          <FilterLinks
            label={classFilter.label}
            current={classe ?? "all"}
            items={[
              { value: "all", label: classFilter.all, href: withParams(path, keep, { classe: undefined }) },
              ...classFilter.items.map((c) => ({ value: c.value, label: c.label, href: withParams(path, keep, { classe: c.value }) })),
            ]}
          />
        )}
        {roles && (
          <FilterLinks
            label={t("roleFilter")}
            current={role ?? "all"}
            items={[
              { value: "all", label: t("role.all"), href: withParams(path, keep, { role: undefined }) },
              ...ROLES.map((x) => ({ value: x, label: t(`role.${x}`), href: withParams(path, keep, { role: x }) })),
            ]}
          />
        )}
      </div>
      {all.length === 0 ? (
        <EmptyState>{t("unavailable")}</EmptyState>
      ) : videos.length === 0 ? (
        <EmptyState>{t("empty")}</EmptyState>
      ) : (
        <>
          <section className="space-y-4">
            <h2 className="text-[26px] font-bold tracking-tight">{t("latest")}</h2>
            <div className={GRID}>
              {latest(videos, 12).map((v) => (
                <VideoCard key={v.id} video={v} meta={meta(v)} />
              ))}
            </div>
          </section>
          {popular.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-[26px] font-bold tracking-tight">{t("popular")}</h2>
              <div className={GRID}>
                {popular.map((v, i) => (
                  <VideoCard key={v.id} video={v} meta={meta(v)} badge={`#${i + 1}`} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
