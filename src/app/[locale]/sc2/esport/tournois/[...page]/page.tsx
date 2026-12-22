import { Suspense } from "react";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Radio, Trophy } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { requestTime } from "@/esport/components/format";
import { sc2MatchKey } from "@/core/predictions/games";
import { VoteSlot } from "@/esport/components/vote-slot";
import { sc2Tournament, sc2Tournaments } from "@/esport/liquipedia/client";
import type { Sc2Side } from "@/esport/liquipedia/sc2-tournament";
import { intlLocale, type Lang } from "@/i18n/format";
import { RaceMark } from "@/games/sc2/components/marks";
import { cn } from "@/lib/utils";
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

function Player({ side, t, align }: { side: Sc2Side; t: Awaited<ReturnType<typeof getTranslations<"Sc2">>>; align: "left" | "right" }) {
  return (
    <Link
      href={`/sc2/joueurs?q=${encodeURIComponent(side.name)}`}
      className={cn("flex min-w-0 items-center gap-2 hover:text-brand-text", align === "right" && "flex-row-reverse text-right")}
    >
      <RaceMark race={side.race} label={side.race ? t(`races.${side.race}`) : ""} className="size-5 shrink-0 sm:size-6" />
      <span className={cn("truncate", side.win ? "font-bold" : "text-muted-foreground")}>{side.name}</span>
    </Link>
  );
}

async function Body({ params }: { params: Promise<{ page: string[] }> }) {
  const [{ page }, t, lang] = await Promise.all([params, getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  const slug = page.map(decodeURIComponent).join("/");
  const [{ hit }, detail] = await Promise.all([find(page), sc2Tournament(slug)]);
  if (detail === "missing") notFound();
  if (!hit && !detail) return <EmptyState>{t("liquipediaDown")}</EmptyState>;
  const info = detail;
  const x = hit?.x;
  const name = x?.name ?? slug.replace(/_/g, " ");
  const start = x?.start ?? info?.info.start ?? null;
  const end = x?.end ?? info?.info.end ?? null;
  const day = (d: string | null) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString(intlLocale(lang), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null);
  await io();
  const now = requestTime();
  const status = hit?.status ?? (end && Date.parse(`${end}T23:59:59Z`) < now ? "finished" : start && Date.parse(`${start}T00:00:00Z`) > now ? "upcoming" : "ongoing");
  const startIn = start ? Math.ceil((Date.parse(`${start}T00:00:00Z`) - now) / DAY) : null;
  const left = end ? Math.ceil((Date.parse(`${end}T23:59:59Z`) - now) / DAY) : null;
  const when =
    status === "upcoming" && startIn !== null
      ? t("startsIn", { n: Math.max(startIn, 0) })
      : status === "ongoing" && left !== null
        ? t("endsIn", { n: Math.max(left, 0) })
        : null;
  const facts = info
    ? ([
        ["organizer", info.info.organizer],
        ["location", info.info.location],
        ["prize", info.info.prize],
        ["tier", info.info.tier],
        ["version", info.info.version],
        ["format", info.info.format],
        ["type", info.info.type],
        ["players", info.info.players],
      ] as const).filter(([, v]) => v)
    : [];
  const time = (at: number | null) => (at ? new Date(at * 1000).toLocaleString(intlLocale(lang), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC" : "");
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
        <h1 className="text-3xl font-semibold tracking-tight break-words sm:text-4xl">{name}</h1>
        <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden />
            {start && end && start !== end ? t("fromTo", { from: day(start)!, to: day(end)! }) : (day(start) ?? x?.dates ?? "")}
          </span>
          {when && <span className="font-semibold text-foreground">{when}</span>}
        </p>
      </header>

      {info?.champion && status === "finished" && (
        <section className="featured-gold flex items-center gap-4 rounded-xl border border-border bg-card p-5">
          <Trophy className="size-9 text-mustard-text" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{t("champion")}</p>
            <Link href={`/sc2/joueurs?q=${encodeURIComponent(info.champion.name)}`} className="flex items-center gap-2 text-2xl font-bold hover:text-brand-text">
              <RaceMark race={info.champion.race} label={info.champion.race ? t(`races.${info.champion.race}`) : ""} className="size-8" />
              {info.champion.name}
            </Link>
          </div>
        </section>
      )}

      {facts.length > 0 && (
        <dl className="grid gap-x-8 gap-y-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t(`facts.${k}`)}</dt>
              <dd className="mt-0.5 truncate font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      <section className="space-y-3">
        <h2 className="text-2xl font-bold tracking-tight">{t("matches")}</h2>
        {info === null ? (
          <p className="text-sm text-muted-foreground">{t("liquipediaDown")}</p>
        ) : info.matches.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noMatches")}</p>
        ) : (
          <ul className="grid gap-2 lg:grid-cols-2">
            {info.matches.map((m, i) => (
              <li key={i} className="rounded-xl border border-border bg-card">
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4 py-3 sm:gap-3">
                  <div className={cn("-ml-4 border-l-4 pl-3", m.a.win ? "border-success" : m.b.win ? "border-danger" : "border-transparent")}>
                    <Player side={m.a} t={t} align="left" />
                  </div>
                  <span className="font-mono text-lg font-bold tabular-nums">
                    {m.a.score ?? "-"} : {m.b.score ?? "-"}
                  </span>
                  <div className={cn("-mr-4 border-r-4 pr-3", m.b.win ? "border-success" : m.a.win ? "border-danger" : "border-transparent")}>
                    <Player side={m.b} t={t} align="right" />
                  </div>
                </div>
                <p className="border-t border-border px-4 py-1.5 text-xs text-muted-foreground">
                  {[time(m.at), m.bestOf ? `Bo${m.bestOf}` : null, m.maps.length ? m.maps.join(" · ") : null].filter(Boolean).join(" · ")}
                </p>
                <VoteSlot
                  game="sc2"
                  tournament={slug}
                  now={now}
                  match={{ key: sc2MatchKey(m), date: m.at ? new Date(m.at * 1000).toISOString() : null, opponents: [m.a.name || null, m.b.name || null], winner: m.a.win ? 1 : m.b.win ? 2 : 0, games: [] }}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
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
