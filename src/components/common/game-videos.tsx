import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { latest, mostViewed, type Video } from "@/games/aoe4/youtube/feed";
import { isRole, isTopic, ROLES, rolesOf, TOPICS, topicsOf } from "@/games/lol/youtube/topics";
import { compact, shortDate, type Lang } from "@/i18n/format";

const LANGS = ["fr", "en"] as const;
const GRID = "grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-x-3 sm:gap-y-5 lg:grid-cols-4";
export type VideoSearch = { langue?: string; theme?: string; role?: string };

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
}: {
  path: string;
  videos: () => Promise<Video[]>;
  searchParams: Promise<VideoSearch>;
  ns?: "GameVideos" | "LolVideos";
  roles?: boolean;
}) {
  const sp = await searchParams;
  const only = LANGS.find((l) => l === sp.langue);
  const topic = isTopic(sp.theme) ? sp.theme : undefined;
  const role = roles && isRole(sp.role) ? sp.role : undefined;
  const [t, lang] = await Promise.all([getTranslations(ns as "GameVideos"), getLocale() as Promise<Lang>]);
  const all = await load();
  const videos = all.filter(
    (v) => (!only || v.lang === only) && (!topic || topicsOf(v.title).includes(topic)) && (!role || rolesOf(v.title).includes(role)),
  );
  const meta = (v: Video) =>
    [v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ");
  const newest = latest(all, 1)[0]?.published;
  const popular = newest ? mostViewed(videos, 8, Date.parse(newest)) : [];
  const keep = { langue: only, theme: topic, role };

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
        <FilterLinks
          label={t("topicFilter")}
          current={topic ?? "all"}
          items={[
            { value: "all", label: t("topic.all"), href: withParams(path, keep, { theme: undefined }) },
            ...TOPICS.map((x) => ({ value: x, label: t(`topic.${x}`), href: withParams(path, keep, { theme: x }) })),
          ]}
        />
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
