import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { getPvpLeaderboard, PVP_BRACKETS, type PvpBracketId } from "@/games/wow/blizzard";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("pvpMetaTitle") };
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function Board({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const b = one(sp.mode) as PvpBracketId;
  const bracket: PvpBracketId = (PVP_BRACKETS as readonly string[]).includes(b) ? b : "3v3";
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  const data = await getPvpLeaderboard(bracket, "eu", lang === "fr" ? "fr_FR" : "en_GB");
  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap gap-2" aria-label={t("pvpMetaTitle")}>
        {PVP_BRACKETS.map((x) => (
          <Link key={x} href={`/wow/pvp?mode=${x}`} className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${x === bracket ? "border-info bg-info/15 text-foreground" : "border-border bg-card hover:border-info"}`}>
            {t(`bracket_${x}` as "bracket_2v2")}
          </Link>
        ))}
      </nav>
      {!data || data.entries.length === 0 ? (
        <EmptyState>{t("pvpDown")}</EmptyState>
      ) : (
        <ol className="divide-y divide-border rounded-xl border border-border bg-card px-3">
          {data.entries.map((e) => (
            <li key={e.rank + e.name}>
              <Link href={`/wow/personnage/eu/${e.realmSlug}/${encodeURIComponent(e.name)}`} className="flex items-center gap-3 py-2.5 text-sm hover:text-brand-text">
                <span className="score w-10 shrink-0 text-muted-foreground">#{e.rank}</span>
                <span className="min-w-0 flex-1 truncate font-medium">
                  {e.name} <span className="text-xs text-muted-foreground">{e.spec && e.cls ? `${e.spec} ${e.cls} · ` : ""}{e.realmSlug}</span>
                </span>
                <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{e.played > 0 ? t("record", { won: e.won, played: e.played }) : ""}</span>
                <span className="score w-14 shrink-0 text-right text-lg font-bold">{e.rating}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <Link href={`/wow/pvp/builds?mode=${bracket}`} className="mr-4 inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
        {t("wowPvpBuildsLink")}
      </Link>
      <Link href={`/wow/pvp/tier-list?mode=${bracket}`} className="inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
        {t("pvpTierLink")}
      </Link>
    </div>
  );
}

export default async function Page(props: PageProps<"/[locale]/wow/pvp">) {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("pvpMetaTitle")}</h1>
        <p className="text-muted-foreground">{t("pvpMetaIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Board searchParams={props.searchParams} />
      </Suspense>
      <WowSources />
    </div>
  );
}
