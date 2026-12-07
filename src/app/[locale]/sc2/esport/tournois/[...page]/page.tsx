import { Suspense } from "react";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarDays, Radio } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { seoMetadata } from "@/core/site/seo";
import { requestTime } from "@/esport/components/format";
import { sc2Tournaments } from "@/esport/liquipedia/client";
import { intlLocale, type Lang } from "@/i18n/format";
import { Sc2Sources } from "@/games/sc2/components/sources";
import { sc2TournamentSlug } from "@/games/sc2/components/tournaments";

const DAY = 86400000;

async function find(segments: string[]) {
  const wanted = segments.map(decodeURIComponent).join("/");
  const data = await sc2Tournaments();
  if (!data) return { data: null, hit: null };
  const all = [
    ...data.ongoing.map((x) => ({ x, status: "ongoing" as const })),
    ...data.upcoming.map((x) => ({ x, status: "upcoming" as const })),
    ...data.finished.map((x) => ({ x, status: "finished" as const })),
  ];
  return { data, hit: all.find((h) => sc2TournamentSlug(h.x.url) === wanted) ?? null };
}

export async function generateMetadata({ params }: PageProps<"/[locale]/sc2/esport/tournois/[...page]">) {
  const [{ page }, locale] = await Promise.all([params, getLocale()]);
  const t = await getTranslations("Sc2");
  const name = decodeURIComponent(page.join("/")).replace(/_/g, " ");
  return seoMetadata({ path: `/sc2/esport/tournois/${page.join("/")}`, locale, title: `${name} · StarCraft II`, description: t("prosHint"), noindex: true });
}

async function Body({ params }: { params: Promise<{ page: string[] }> }) {
  const [{ page }, t, lang] = await Promise.all([params, getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  const { data, hit } = await find(page);
  if (!data) return <EmptyState>{t("liquipediaDown")}</EmptyState>;
  if (!hit) notFound();
  const { x, status } = hit;
  const day = (d: string | null) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString(intlLocale(lang), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null);
  await io();
  const now = requestTime();
  const startIn = x.start ? Math.ceil((Date.parse(`${x.start}T00:00:00Z`) - now) / DAY) : null;
  const left = x.end ? Math.ceil((Date.parse(`${x.end}T23:59:59Z`) - now) / DAY) : null;
  const when =
    status === "upcoming" && startIn !== null
      ? t("startsIn", { n: Math.max(startIn, 0) })
      : status === "ongoing" && left !== null
        ? t("endsIn", { n: Math.max(left, 0) })
        : null;
  const others = (status === "finished" ? data.finished : status === "upcoming" ? data.upcoming : data.ongoing).filter((o) => o.url !== x.url).slice(0, 5);
  return (
    <div className="space-y-8">
      <Link href="/sc2/esport" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> {t("esportTitle")}
      </Link>
      <header className="space-y-3">
        <span
          className={
            status === "ongoing"
              ? "inline-flex items-center gap-1.5 rounded-full bg-danger/15 px-3 py-1 text-xs font-bold text-danger"
              : "inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground"
          }
        >
          {status === "ongoing" && <Radio className="size-3.5" aria-hidden />}
          {t(`status.${status}`)}
        </span>
        <h1 className="text-4xl font-semibold tracking-tight">{x.name}</h1>
        <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden />
            {x.start && x.end && x.start !== x.end ? t("fromTo", { from: day(x.start)!, to: day(x.end)! }) : (day(x.start) ?? x.dates)}
          </span>
          {when && <span className="font-semibold text-foreground">{when}</span>}
        </p>
      </header>
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">{t("bracketTitle")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("bracketSoon")}</p>
        <a href={x.url} rel="noopener" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-text hover:underline">
          {t("seeOnLiquipedia")} <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      </section>
      {others.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t(`status.${status}Others`)}</h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {others.map((o) => (
              <li key={o.url}>
                <Link href={`/sc2/esport/tournois/${sc2TournamentSlug(o.url)}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-brand-text">
                  <span className="truncate font-medium">{o.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{o.dates}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Sc2Sources liquipedia />
    </div>
  );
}

export default function Sc2TournamentPage({ params }: PageProps<"/[locale]/sc2/esport/tournois/[...page]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <Body params={params} />
    </Suspense>
  );
}
