import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import type { Lang } from "@/i18n/format";
import { seoPage } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { ChevronRight, ExternalLink } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PageSources } from "@/components/common/page-sources";
import { dateRange, tournamentHref } from "@/esport/components/format";
import { aoe4Tournaments } from "@/esport/liquipedia/client";
import { wikiPage } from "@/esport/liquipedia/player";
import { tierRank, type Tournament } from "@/esport/liquipedia/tournaments";
import { STARTGG, STARTGG_TIER, startggEnabled } from "@/esport/startgg/client";

export const generateMetadata = () => seoPage("esport", "/aoe4/esport");

type T = (key: "tierLabel" | "beats" | "players", values?: Record<string, string | number>) => string;

const TIER_STYLE: Record<string, string> = {
  "S-Tier": "border-mustard bg-mustard/15",
  "A-Tier": "border-brand bg-brand/10",
  "B-Tier": "border-teal bg-teal/15",
};

/** "S-Tier" → S, "Monthly ( C )" → C, "Qualifier" → Q. */
function tierLetter(tier: string): string {
  if (tier === STARTGG_TIER) return "SG";
  const m = tier.match(/^([SABCD])-Tier$/) ?? tier.match(/\(\s*([SABCD])\s*\)/);
  return m ? m[1] : tier.slice(0, 1).toUpperCase();
}

function Tier({ tier, t }: { tier: string; t: T }) {
  const letter = tierLetter(tier);
  return (
    <span
      title={tier}
      aria-label={t("tierLabel", { tier })}
      className={`inline-flex size-7 shrink-0 rounded-md items-center justify-center border font-pixel text-xs leading-none text-foreground ${TIER_STYLE[`${letter}-Tier`] ?? "border-border"}`}
    >
      {letter}
    </span>
  );
}

function Row({ tr, result, t, lang }: { tr: Tournament; result?: boolean; t: T; lang: Lang }) {
  const dates = dateRange(tr.start, tr.end, lang) ?? tr.dates;
  // A start.gg cup has no page of ours: it opens on start.gg (Martin, 16/12).
  const external = tr.url.startsWith(STARTGG);
  const cls = "group flex items-center gap-3 py-2.5 text-sm hover:text-brand-text";
  const body = (
    <>
      <Tier tier={tr.tier} t={t} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{tr.name}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {result && tr.winner ? (
            <>
              <span className="text-foreground">{tr.winner}</span> {t("beats")} {tr.runnerUp ?? "?"}
            </>
          ) : (
            [tr.location, tr.participants && t("players", { n: tr.participants })].filter(Boolean).join(" · ")
          )}
        </span>
        <span className="block text-xs tabular-nums text-muted-foreground sm:hidden">
          {[dates, tr.prize].filter(Boolean).join(" · ")}
        </span>
      </span>
      <span className="hidden shrink-0 text-right text-xs tabular-nums text-muted-foreground sm:block">
        <span className="block">{dates}</span>
        {tr.prize && <span className="block text-foreground">{tr.prize}</span>}
      </span>
      {external ? (
        <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      ) : (
        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
      )}
    </>
  );
  return external ? (
    <a href={tr.url} target="_blank" rel="noopener noreferrer" className={cls}>
      {body}
    </a>
  ) : (
    <Link href={tournamentHref(wikiPage(tr.url) ?? "")} className={cls}>
      {body}
    </Link>
  );
}

function Block({ id, title, list, result, empty, featured, t, lang }: { id?: string; title: string; list: Tournament[]; result?: boolean; empty: string; featured?: boolean; t: T; lang: Lang }) {
  return (
    <section id={id} className="min-w-0 scroll-mt-24 space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <Card className={featured ? "shadow-stack mr-2.5 mb-2.5" : undefined}>
        <CardContent className="divide-y divide-border">
          {list.length === 0 ? <p className="py-3 text-sm text-muted-foreground">{empty}</p> : list.map((x) => <Row key={x.url} tr={x} result={result} t={t} lang={lang} />)}
        </CardContent>
      </Card>
    </section>
  );
}

async function Tournaments() {
  const [t, lang] = await Promise.all([getTranslations("Aoe4EsportHome"), getLocale() as Promise<Lang>]);
  const data = await aoe4Tournaments();
  if (!data)
    return (
      <p className="text-sm text-muted-foreground">
        {t.rich("down", { link: (c) => <a className="underline underline-offset-2" href="https://liquipedia.net/ageofempires/Age_of_Empires_IV/Tournaments">{c}</a> })}
      </p>
    );
  const major = (t: Tournament) => tierRank(t.tier) < 3;
  const ongoing = [...data.ongoing.filter(major), ...data.ongoing.filter((t) => !major(t))].slice(0, 8);
  const upcoming = data.upcoming.slice(0, 8);
  const results = data.finished.filter(major).slice(0, 10);
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        <Block featured title={t("ongoing")} list={ongoing} empty={t("noOngoing")} t={t} lang={lang} />
        <Block title={t("upcoming")} list={upcoming} empty={t("noUpcoming")} t={t} lang={lang} />
      </div>
      <Block id="vainqueurs" title={t("winners")} list={results} result empty={t("noResults")} t={t} lang={lang} />
      <p className="text-xs text-muted-foreground">
        {t("updated", { date: new Date(data.fetchedAt).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" }) })}
      </p>
    </>
  );
}

export default async function EsportPage() {
  const t = await getTranslations("Aoe4EsportHome");
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-pixel text-3xl">{t("title")}</h1>
        <Link href="/aoe4/esport/pronostics" className="inline-flex h-9 items-center rounded-lg border border-brand/60 px-3 text-sm font-medium text-brand-text hover:bg-brand/10">
          {t("predict")}
        </Link>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">{t("loading")}</p>}>
        <Tournaments />
      </Suspense>
      <PageSources
        summary={
          <>
            <a className="underline underline-offset-2" href="https://liquipedia.net/ageofempires">
              Liquipedia
            </a>
            ,{" "}
            <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-sa/3.0/">
              CC BY-SA
            </a>
            {startggEnabled() && (
              <>
                {" "}·{" "}
                <a className="underline underline-offset-2" href="https://www.start.gg">
                  start.gg
                </a>
              </>
            )}
          </>
        }
      >
        {t("sources")}
      </PageSources>
    </div>
  );
}
