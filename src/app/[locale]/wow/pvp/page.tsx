import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { PVP_BRACKETS, type PvpBracketId } from "@/games/wow/blizzard";
import { CLASSES, CLASS_SPECS } from "@/games/wow/classes";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { TopBuildView } from "@/games/wow/components/top-build-view";
import { WowSources } from "@/games/wow/components/wow-parts";
import { getPvpSpecUsage } from "@/games/wow/pvp";
import { getPvpSpecBuild } from "@/games/wow/pvp-builds";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("pvpMetaTitle") };
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const chip = (on: boolean) => `flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition ${on ? "border-info bg-info/15 font-semibold" : "border-border bg-card hover:border-info/60"}`;
/** Solo first, then the team ladders. */
const ORDER: PvpBracketId[] = ["shuffle", "2v2", "3v3", "blitz", "rbg"];
const MIN_BUILD = 5;

async function Board({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const b = one(sp.mode) as PvpBracketId;
  const bracket: PvpBracketId = (PVP_BRACKETS as readonly string[]).includes(b) ? b : "shuffle";
  const [t, lang, usage] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>, getPvpSpecUsage(bracket)]);
  const q = (o: Record<string, string>) => `/wow/pvp?${new URLSearchParams({ mode: bracket, ...o })}`;
  const tabs = (
    <nav className="flex flex-wrap gap-2" aria-label={t("pvpMetaTitle")}>
      {ORDER.map((x) => (
        <Link key={x} href={`/wow/pvp?${new URLSearchParams({ mode: x, ...(one(sp.classe) ? { classe: one(sp.classe) } : {}), ...(one(sp.spec) ? { spec: one(sp.spec) } : {}) })}`} className={chip(x === bracket)}>
          {t(`bracket_${x}` as "bracket_2v2")}
        </Link>
      ))}
    </nav>
  );
  if (!usage) return <div className="space-y-4">{tabs}<EmptyState>{t("pvpDown")}</EmptyState></div>;

  const cls = CLASSES.find((c) => c === one(sp.classe)) ?? null;
  const spec = cls && CLASS_SPECS[cls]?.includes(one(sp.spec)) ? one(sp.spec) : null;
  const present = (c: string, s: string) => usage.specs.find((x) => x.cls === c && x.spec === s);
  // The build shown: the spec picked, else the best-placed spec of the class picked, else the best-placed spec of the ladder. Never nothing.
  const wanted = cls && spec ? present(cls, spec) : null;
  const shown =
    wanted && wanted.n >= MIN_BUILD
      ? wanted
      : (cls ? usage.specs.find((x) => x.cls === cls && x.n >= MIN_BUILD) : null) ?? usage.specs.find((x) => x.n >= MIN_BUILD) ?? usage.specs[0];
  const fallback = !!(cls && spec && shown && (shown.cls !== cls || shown.spec !== spec));

  const rows = usage.specs
    .flatMap((s) => s.players.map((p) => ({ ...p, cls: s.cls, spec: s.spec })))
    .filter((p) => (!cls || p.cls === cls) && (!spec || p.spec === spec))
    .sort((a, c) => a.rank - c.rank)
    .slice(0, 50);
  const build = shown ? await getPvpSpecBuild(bracket, shown.cls, shown.spec) : null;
  return (
    <div className="space-y-6">
      {tabs}
      <div className="space-y-2">
        <ul className="flex flex-wrap gap-1.5" aria-label={t("classesTitle")}>
          <li><Link href={q({})} className={chip(!cls)}>{t("allClasses")}</Link></li>
          {CLASSES.map((c) => (
            <li key={c}>
              <Link href={q({ classe: c })} className={chip(cls === c)} aria-label={c} title={c}>
                <Suspense fallback={<span className="size-7" />}><ClassIcon cls={c} size={28} /></Suspense>
              </Link>
            </li>
          ))}
        </ul>
        {cls && (
          <ul className="flex flex-wrap gap-1.5" aria-label={t("topPick")}>
            {(CLASS_SPECS[cls] ?? []).map((s) => (
              <li key={s}>
                <Link href={q({ classe: cls, spec: s })} className={chip(spec === s)} aria-label={s}>
                  <Suspense fallback={<span className="size-7" />}><ClassIcon cls={cls} spec={s} size={28} /></Suspense>
                  <span>{s}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("pvpNoPlayers")}</p>
      ) : (
        <ol className="divide-y divide-border rounded-xl border border-border bg-card px-3">
          {rows.map((e) => (
            <li key={`${e.rank}-${e.name}`}>
              <Link href={`/wow/personnage/eu/${e.realmSlug}/${encodeURIComponent(e.name)}`} className="flex min-h-12 items-center gap-3 py-2 text-sm hover:text-brand-text">
                <span className="score w-9 shrink-0 text-muted-foreground">#{e.rank}</span>
                <Suspense fallback={<span className="size-7" />}><ClassIcon cls={e.cls} spec={e.spec} size={28} /></Suspense>
                <span className="min-w-0 flex-1 truncate font-medium">
                  {e.name} <span className="text-xs font-normal text-muted-foreground">{e.spec} {e.cls} · {e.realmSlug}</span>
                </span>
                <span className="score w-14 shrink-0 text-right text-lg font-bold">{e.rating}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      {shown && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <Suspense fallback={null}><ClassIcon cls={shown.cls} spec={shown.spec} size={44} /></Suspense>
            <h2 className="text-2xl font-semibold">{shown.spec} {shown.cls} <span className="text-base font-normal text-muted-foreground">· {t(`bracket_${bracket}` as "bracket_2v2")}</span></h2>
          </div>
          {fallback && <p className="text-sm text-muted-foreground">{t("pvpFallback", { spec: `${spec} ${cls}` })}</p>}
          {build ? (
            <>
              <p className="text-sm text-muted-foreground">{t("pvpBuildsBasis", { n: build.players })}</p>
              <TopBuildView stats={build.stats[lang === "fr" ? "fr" : "en"]} />
            </>
          ) : (
            <EmptyState>{t("pvpBuildsDown")}</EmptyState>
          )}
        </section>
      )}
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
