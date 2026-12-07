import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { PageSources } from "@/components/common/page-sources";
import { wikiTournament, wowTournamentMatches } from "@/esport/liquipedia/client";
import { intlLocale, num, type Lang } from "@/i18n/format";

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/esport/[...page]">) {
  const { page } = await params;
  return { title: decodeURIComponent(page.join("/")).replace(/_/g, " ") };
}

const place = (from: number, to: number) => (from === to ? `${from}` : `${from}–${to}`);

async function Tournament({ params }: { params: Promise<{ page: string[] }> }) {
  const { page } = await params;
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  const slug = decodeURIComponent(page.join("/"));
  const [res, matches] = await Promise.all([wikiTournament("worldofwarcraft", slug), wowTournamentMatches(slug)]);
  if (res === "missing") notFound();
  if (!res) return <EmptyState>{t("liquipediaDown")}</EmptyState>;
  const date = (d: string | null) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString(intlLocale(lang), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null);
  const when = res.start && res.end && res.start !== res.end ? `${date(res.start)} – ${date(res.end)}` : date(res.start);
  const facts = [
    [t("when"), when],
    [t("where"), res.location],
    [t("organizer"), res.organizer],
    [t("prizePool"), res.prizeUsd ? `${num(res.prizeUsd, lang)} $` : null],
    [t("format"), res.format],
  ].filter((f): f is [string, string] => !!f[1]);
  const slots = res.prizes.filter((p) => p.opponents.length > 0);
  return (
    <article className="space-y-8">
      <header className="space-y-2">
        <Link href="/wow/esport" className="text-sm text-muted-foreground hover:text-foreground">
          ← {t("esportTitle")}
        </Link>
        <h1 className="text-4xl font-semibold tracking-tight">{res.name}</h1>
        {facts.length > 0 && (
          <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map(([k, v]) => (
              <div key={k} className="rounded-xl border border-border bg-card px-3 py-2">
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>
      {slots.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{t("results")}</h2>
          <ol className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {slots.map((p) => (
              <li key={`${p.from}-${p.to}`} className="flex items-baseline gap-4 py-2.5">
                <span className="w-12 shrink-0 font-mono text-sm text-muted-foreground">{place(p.from, p.to)}</span>
                <span className="min-w-0 flex-1 font-medium">{p.opponents.join(", ")}</span>
                {p.usd != null && <span className="shrink-0 font-mono text-sm tabular-nums">{num(p.usd, lang)} $</span>}
              </li>
            ))}
          </ol>
        </section>
      )}
      {matches && matches.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{t("matches")}</h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-3 sm:px-4">
            {matches.slice(0, 120).map((m, i) => (
              <li key={`${m.at}-${i}`} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-2.5 text-sm sm:gap-4">
                <span className={`min-w-0 truncate text-right ${m.a.win ? "font-bold" : "text-muted-foreground"}`}>{m.a.name}</span>
                <span className="score shrink-0 rounded-md bg-muted/60 px-2 py-0.5 text-center font-bold">
                  {m.a.score ?? "–"} : {m.b.score ?? "–"}
                </span>
                <span className={`min-w-0 truncate ${m.b.win ? "font-bold" : "text-muted-foreground"}`}>{m.b.name}</span>
                {m.at && <span className="col-span-3 text-center text-xs text-muted-foreground">{new Date(m.at * 1000).toLocaleString(intlLocale(lang), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })}{m.bestOf ? ` · Bo${m.bestOf}` : ""}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {res.participants.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{t("players", { n: res.participants.length })}</h2>
          <ul className="flex flex-wrap gap-2">
            {res.participants.slice(0, 80).map((p) => (
              <li key={p} className="rounded-lg border border-border bg-card px-2.5 py-1 text-sm">
                {p}
              </li>
            ))}
          </ul>
        </section>
      )}
      {slots.length === 0 && res.participants.length === 0 && !(matches && matches.length > 0) && <EmptyState>{t("noResultsYet")}</EmptyState>}
      <PageSources summary={t("liquipediaCredit")}>{t("sourceLiquipedia")}</PageSources>
    </article>
  );
}

export default function Page({ params }: PageProps<"/[locale]/wow/esport/[...page]">) {
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">…</p>}>
      <Tournament params={params} />
    </Suspense>
  );
}
