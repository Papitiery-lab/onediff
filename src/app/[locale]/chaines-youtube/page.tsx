import { connection } from "next/server";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { PageSources } from "@/components/common/page-sources";
import { inspectChannel, type ChannelState, type CreatorChannel } from "@/core/youtube/channel-feed";
import { FOLLOWED } from "@/core/youtube/registry";
import { seoPage } from "@/core/site/seo";
import { shortDate, type Lang } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export const generateMetadata = () => seoPage("followedChannels", "/chaines-youtube");

const TONE: Record<ChannelState, string> = {
  ok: "border-success/50 bg-success/10 text-foreground",
  silent: "border-warning/50 bg-warning/10 text-foreground",
  "no-id": "border-border text-muted-foreground",
  "wrong-name": "border-border text-muted-foreground",
  "off-topic": "border-border text-muted-foreground",
};
const LABEL: Record<ChannelState, "found" | "silent" | "noId" | "wrongName" | "offTopic"> = {
  ok: "found",
  silent: "silent",
  "no-id": "noId",
  "wrong-name": "wrongName",
  "off-topic": "offTopic",
};

async function Row({ channel }: { channel: CreatorChannel }) {
  // Asked at request time only: a build must never wait on 190 YouTube channels.
  await connection();
  const [t, lang] = await Promise.all([getTranslations("FollowedChannels"), getLocale() as Promise<Lang>]);
  // A failure here is YouTube being busy (not cached, so a refresh asks again), not a missing channel.
  const st = await inspectChannel(channel).catch(() => null);
  if (!st) {
    return (
      <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border border-border px-3 py-2 text-sm">
        <span className="font-semibold">{channel.name}</span>
        <span className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">{t("unreachable")}</span>
      </li>
    );
  }
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border border-border px-3 py-2 text-sm">
      <span className="min-w-0">
        <span className="font-semibold">{channel.name}</span>
        <span className="ml-2 text-muted-foreground">{t("lang", { l: channel.lang })}</span>
        {st.lastUpload && <span className="ml-2 text-muted-foreground">{t("lastUpload", { date: shortDate(st.lastUpload, lang) })}</span>}
        {st.total > 0 && <span className="ml-2 text-muted-foreground">{t("kept", { kept: st.kept, total: st.total })}</span>}
      </span>
      <span className={cn("rounded-md border px-2 py-0.5 text-xs", TONE[st.state])}>{t(LABEL[st.state])}</span>
    </li>
  );
}

export default async function Page() {
  const t = await getTranslations("FollowedChannels");
  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("intro")}</p>
        <PageSources>{t("note")}</PageSources>
      </header>
      {FOLLOWED.map((g) => (
        <section key={g.game} className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[26px] font-bold tracking-tight">{g.label}</h2>
            <Link href={g.href} className="text-sm font-medium text-brand-text hover:underline">
              {t("seeVideos")}
            </Link>
          </div>
          <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
            <ul className="grid gap-2 md:grid-cols-2">
              {g.channels.map((c) => (
                <Suspense key={c.name} fallback={<li className="h-10 animate-pulse rounded-lg border border-border" />}>
                  <Row channel={c} />
                </Suspense>
              ))}
            </ul>
          </Suspense>
        </section>
      ))}
    </div>
  );
}
