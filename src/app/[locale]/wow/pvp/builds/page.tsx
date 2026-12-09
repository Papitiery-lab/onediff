import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { CLASSES, CLASS_SPECS } from "@/games/wow/classes";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { TopBuildView } from "@/games/wow/components/top-build-view";
import { WowSources } from "@/games/wow/components/wow-parts";
import { PVP_BRACKETS, type PvpBracketId } from "@/games/wow/blizzard";
import { getPvpSpecBuild } from "@/games/wow/pvp-builds";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("pvpBuildsTitle") };
}

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const chip = (on: boolean) => `flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm ${on ? "border-info bg-info/15 font-semibold" : "border-border hover:border-info/60"}`;
/** Solo first, then the team ladders (Martin's order). */
const ORDER: PvpBracketId[] = ["shuffle", "2v2", "3v3", "blitz", "rbg"];

async function Top({ searchParams }: { searchParams: SP }) {
  const [t, lang, sp] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>, searchParams]);
  const b = one(sp.mode) as PvpBracketId;
  const bracket: PvpBracketId = (PVP_BRACKETS as readonly string[]).includes(b) ? b : "shuffle";
  const cls = CLASSES.find((c) => c === one(sp.classe)) ?? null;
  const spec = cls && CLASS_SPECS[cls]?.includes(one(sp.spec)) ? one(sp.spec) : null;
  const href = (o: Record<string, string>) => `/wow/pvp/builds?${new URLSearchParams({ mode: bracket, ...(cls ? { classe: cls } : {}), ...o })}`;
  const data = cls && spec ? await getPvpSpecBuild(bracket, cls, spec) : null;
  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-2" aria-label={t("pvpMetaTitle")}>
        {ORDER.map((x) => (
          <Link key={x} href={`/wow/pvp/builds?${new URLSearchParams({ mode: x, ...(cls ? { classe: cls } : {}), ...(spec ? { spec } : {}) })}`} className={chip(x === bracket)}>
            {t(`bracket_${x}` as "bracket_2v2")}
          </Link>
        ))}
      </nav>
      <ul className="flex flex-wrap gap-2" aria-label={t("classesTitle")}>
        {CLASSES.map((c) => (
          <li key={c}>
            <Link href={`/wow/pvp/builds?${new URLSearchParams({ mode: bracket, classe: c })}`} className={chip(cls === c)} aria-label={c}>
              <Suspense fallback={null}><ClassIcon cls={c} size={28} /></Suspense>
              <span className="hidden sm:inline">{c}</span>
            </Link>
          </li>
        ))}
      </ul>
      {cls && (
        <ul className="flex flex-wrap gap-2" aria-label={t("topPick")}>
          {(CLASS_SPECS[cls] ?? []).map((s) => (
            <li key={s}>
              <Link href={href({ spec: s })} className={chip(spec === s)} aria-label={s}>
                <Suspense fallback={null}><ClassIcon cls={cls} spec={s} size={28} /></Suspense>
                <span>{s}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!cls || !spec ? (
        <EmptyState>{t("pvpBuildsPick")}</EmptyState>
      ) : !data ? (
        <EmptyState>{t("pvpBuildsDown")}</EmptyState>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Suspense fallback={null}><ClassIcon cls={cls} spec={spec} size={44} /></Suspense>
            <h2 className="text-2xl font-semibold">{spec} {cls} <span className="text-base font-normal text-muted-foreground">· {t(`bracket_${bracket}` as "bracket_2v2")}</span></h2>
          </div>
          <p className="text-sm text-muted-foreground">{t("pvpBuildsBasis", { n: data.players })}</p>
          <TopBuildView stats={data.stats[lang === "fr" ? "fr" : "en"]} localized />
        </div>
      )}
    </div>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/wow/pvp/builds">) {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("pvpBuildsTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("pvpBuildsIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Top searchParams={searchParams} />
      </Suspense>
      <WowSources />
    </div>
  );
}
