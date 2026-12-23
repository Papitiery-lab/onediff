import { getLocale, getTranslations } from "next-intl/server";
import { compact, shortDate, type Lang } from "@/i18n/format";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { latest } from "@/games/aoe4/youtube/feed";
import { wowVideos } from "@/games/wow/youtube/client";

export type ForeverTopic = "dungeons" | "raids" | "pvp";
const FOREVER = /forever|classic|anniversary|tbc|burning crusade|wotlk|wrath|season of/i;
const TOPIC: Record<ForeverTopic, RegExp> = {
  dungeons: /dungeon|donjon|instance|heroic|h[ée]ro[ïi]que|stratholme|scholomance|blackrock|deadmines|mortemines|sc[ée]nes? de/i,
  raids: /raid|naxx|karazhan|sunwell|molten|blackwing|ahn'?qiraj|ssc|tempest|black temple|boss/i,
  pvp: /pvp|jcj|arena|ar[èe]ne|battleground|champ de bataille|warsong|alterac|arathi|honou?r|honneur|rated/i,
};

/**
 * Guide videos for WoW Forever, picked out of the channels the site already follows (the feeds are cached, nothing new
 * is fetched): the ones that talk about Forever or Classic and about the topic. Empty topics say so instead of vanishing.
 */
/** True when at least one Forever video matches one of the topics (the home hides the whole block otherwise). */
export async function hasForeverVideos(topics: ForeverTopic[]): Promise<boolean> {
  const forever = (await wowVideos()).filter((v) => FOREVER.test(v.title));
  return forever.some((v) => topics.some((k) => TOPIC[k].test(v.title)));
}

export async function ForeverVideos({ topics, limit = 4, hideEmpty = false }: { topics: ForeverTopic[]; limit?: number; hideEmpty?: boolean }) {
  const [t, lang, all] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>, wowVideos()]);
  const forever = all.filter((v) => FOREVER.test(v.title));
  return (
    <div className="space-y-8">
      {topics.map((k) => {
        const mine = forever.filter((v) => TOPIC[k].test(v.title));
        if (hideEmpty && mine.length === 0) return null;
        const list = latest([...mine.filter((v) => v.lang === lang), ...mine.filter((v) => v.lang !== lang)], limit);
        return (
          <section key={k} className="space-y-3">
            <h2 className="text-xl font-semibold">{t(`foreverVideos_${k}` as "foreverVideos_pvp")}</h2>
            {list.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("foreverVideosEmpty")}</p>
            ) : (
              <div className="grid grid-cols-2 gap-x-2 gap-y-4 lg:grid-cols-4">
                {list.map((v) => (
                  <VideoCard key={v.id} video={v} meta={[v.channel, v.published && shortDate(v.published, lang), v.views != null && t("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ")} />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
