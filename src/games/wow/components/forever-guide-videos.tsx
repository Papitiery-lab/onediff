import { getLocale, getTranslations } from "next-intl/server";
import { compact, shortDate, type Lang } from "@/i18n/format";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { pickForeverVideos, type ForeverVideoTopic } from "@/games/wow/forever-video-list";

/**
 * Hand-picked guide videos for a WoW Forever page: in the page language first, the other languages only when there are too few
 * (tagged with their language), and never more than two from one channel.
 */
export async function ForeverGuideVideos({ topic, limit = 8, min = 4 }: { topic: ForeverVideoTopic | "raid"; limit?: number; min?: number }) {
  const [t, tw, locale] = await Promise.all([getTranslations("WowAdvice"), getTranslations("Wow"), getLocale()]);
  const lang = (locale === "en" ? "en" : "fr") as Lang;
  const list = pickForeverVideos(topic, lang, { limit, min });
  if (list.length === 0) return null;
  return (
    <section className="space-y-3" aria-labelledby={`fv-${topic}`}>
      <h2 id={`fv-${topic}`} className="text-xl font-semibold">
        {t("videosHeading")}
      </h2>
      <div className="grid grid-cols-2 gap-x-2 gap-y-4 lg:grid-cols-4">
        {list.map((v) => (
          <VideoCard
            key={v.id}
            video={{ id: v.id, title: v.title, channel: v.channel, published: v.date, views: v.views, lang: v.lang === "de" ? undefined : v.lang }}
            badge={v.lang === lang ? undefined : v.lang.toUpperCase()}
            meta={[v.channel, shortDate(v.date, lang), tw("views", { n: compact(v.views, lang) })].join(" · ")}
          />
        ))}
      </div>
    </section>
  );
}
