import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { ArrowUpRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { num, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { tftLiveStreams } from "@/games/tft/watch/live";

export async function generateMetadata() {
  return autoSeo("/tft/regarder", (await getTranslations("Tft"))("watchTitle"));
}

const chip = (on: boolean) =>
  cn("inline-flex items-center rounded-lg border px-3 py-1.5 text-sm transition-colors", on ? "border-info bg-info-surface font-semibold text-info-text" : "border-border text-muted-foreground hover:border-info/60 hover:text-foreground");

async function Streams({ searchParams }: { searchParams: Promise<{ langue?: string }> }) {
  const { langue } = await searchParams;
  const only = langue === "fr" || langue === "en" ? langue : undefined;
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const all = await tftLiveStreams();
  if (all === null) return <EmptyState>{t("watchDown")}</EmptyState>;
  const streams = all.filter((s) => !only || s.lang === only);
  return (
    <>
      <nav className="flex flex-wrap gap-2" aria-label={t("watchLang")}>
        {[undefined, "fr", "en"].map((l) => (
          <Link key={l ?? "all"} href={l ? `/tft/regarder?langue=${l}` : "/tft/regarder"} scroll={false} className={chip(only === l)}>
            {l === "fr" ? "Français" : l === "en" ? "English" : t("all")}
          </Link>
        ))}
      </nav>
      {streams.length === 0 ? (
        <EmptyState>{t("watchNone")}</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {streams.map((s) => (
            <li key={s.login}>
              <a href={`https://www.twitch.tv/${s.login}`} rel="noopener" className="group block overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-info/60">
                <span className="relative block aspect-video bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element -- Twitch preview */}
                  <img src={s.thumbnail} alt="" loading="lazy" className="size-full object-cover" />
                  <span className="absolute top-2 left-2 rounded bg-danger px-1.5 py-0.5 text-xs font-bold text-white">{t("live")}</span>
                  <span className="absolute right-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-xs text-white">{t("viewers", { n: num(s.viewers, lang) })}</span>
                </span>
                <span className="block space-y-0.5 px-3.5 py-3">
                  <span className="flex items-center gap-1.5 font-semibold">
                    {s.name} <span className="rounded bg-muted px-1.5 text-xs font-bold text-muted-foreground uppercase">{s.lang}</span>
                    <ArrowUpRight className="ml-auto size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                  </span>
                  <span className="line-clamp-2 text-sm text-muted-foreground">{s.title}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/tft/regarder">) {
  const t = await getTranslations("Tft");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">{t("watchTitle")}</h1>
        <p className="mt-1 text-muted-foreground">{t("watchHint")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/tft/videos" className={chip(false)}>{t("watchVideos")}</Link>
      </div>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/60" />}>
        <Streams searchParams={searchParams as Promise<{ langue?: string }>} />
      </Suspense>
      <p className="text-xs text-muted-foreground">{t("watchSource")}</p>
    </div>
  );
}
