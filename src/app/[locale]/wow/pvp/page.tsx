import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import type { Lang } from "@/i18n/format";
import { PVP_BRACKETS, isSpecBracket, type PvpBracketId } from "@/games/wow/blizzard";
import { CLASSES, CLASS_SPECS, classLabel, specLabel } from "@/games/wow/classes";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { TopBuildView } from "@/games/wow/components/top-build-view";
import { WowSources } from "@/games/wow/components/wow-parts";
import { getPvpSpecLadder, getPvpSpecUsage } from "@/games/wow/pvp";
import { DataStamp } from "@/games/wow/components/data-stamp";
import { getPvpSpecBuild } from "@/games/wow/pvp-builds";

export async function generateMetadata() {
  return autoSeo("/wow/pvp", (await getTranslations("Wow"))("pvpMetaTitle"));
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const chip = (on: boolean) => `flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition ${on ? "border-info bg-info/15 font-semibold" : "border-border bg-card hover:border-info/60"}`;
/** Solo first, then the team ladders. */
const ORDER: PvpBracketId[] = ["shuffle", "2v2", "3v3", "blitz", "rbg"];
/** Below this many players of a spec on a team ladder, the spec is shown on its Solo Shuffle ladder instead (that ladder always has its players). */
const MIN_TEAM = 5;

type Row = { rank: number; name: string; realmSlug: string; rating: number; cls: string; spec: string };

/** Filters first (they need nothing), the ladder and the build stream in after. */
async function Shell({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const b = one(sp.mode) as PvpBracketId;
  const bracket: PvpBracketId = (PVP_BRACKETS as readonly string[]).includes(b) ? b : "shuffle";
  const cls = CLASSES.find((c) => c === one(sp.classe)) ?? null;
  const spec = cls && CLASS_SPECS[cls]?.includes(one(sp.spec)) ? one(sp.spec) : null;
  const t = await getTranslations("Wow");
  const q = (o: Record<string, string>) => `/wow/pvp?${new URLSearchParams({ mode: bracket, ...o })}`;
  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-2" aria-label={t("pvpMetaTitle")}>
        {ORDER.map((x) => (
          <Link key={x} href={`/wow/pvp?${new URLSearchParams({ mode: x, ...(cls ? { classe: cls } : {}), ...(spec ? { spec } : {}) })}`} className={chip(x === bracket)}>
            {t(`bracket_${x}` as "bracket_2v2")}
          </Link>
        ))}
      </nav>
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
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/60" />}>
        <Results bracket={bracket} cls={cls} spec={spec} all={one(sp.tout) === "1"} />
      </Suspense>
      <Link href={`/wow/pvp/tier-list?mode=${bracket}`} className="inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
        {t("pvpTierLink")}
      </Link>
    </div>
  );
}

/** The ladder shows its first 10 players, the 50 on request: 50 rows of icons and links were a quarter of the page's weight. */
const SHOWN = 10;

async function Results({ bracket, cls, spec, all }: { bracket: PvpBracketId; cls: string | null; spec: string | null; all: boolean }) {
  const [t, lang, usage] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>, getPvpSpecUsage(bracket)]);
  if (!usage) return <EmptyState>{t("pvpDown")}</EmptyState>;
  const present = (c: string, s: string) => usage.specs.find((x) => x.cls === c && x.spec === s);

  // The spec whose build is shown: the one picked, else the best-placed spec of the class picked, else the best-placed spec of the ladder. Never nothing.
  let pick: { cls: string; spec: string };
  if (cls && spec) pick = { cls, spec };
  else if (cls) {
    const best = usage.specs.find((x) => x.cls === cls);
    pick = { cls, spec: best?.spec ?? CLASS_SPECS[cls][0] };
  } else pick = { cls: usage.specs[0].cls, spec: usage.specs[0].spec };

  // Where that spec's players come from: its own Solo Shuffle or Blitz ladder (always full), or the team ladder when enough of them are there, or else Solo Shuffle with a note.
  const onTeam = !isSpecBracket(bracket);
  const inTeam = present(pick.cls, pick.spec)?.n ?? 0;
  const eff: PvpBracketId = onTeam && inTeam < MIN_TEAM ? "shuffle" : bracket;
  const fallback = eff !== bracket;

  let rows: Row[];
  if (!cls) {
    // No filter: the whole top of the ladder, each player with their spec.
    rows = usage.specs.flatMap((s) => s.players.map((p) => ({ ...p, cls: s.cls, spec: s.spec })));
  } else if (!spec && onTeam) {
    rows = usage.specs.filter((s) => s.cls === cls).flatMap((s) => s.players.map((p) => ({ ...p, cls: s.cls, spec: s.spec })));
  } else {
    rows = [];
  }
  if (rows.length === 0 || (spec && cls)) {
    // A spec picked (or a class without players on this ladder): that spec's players.
    if (isSpecBracket(eff)) {
      const ladder = await getPvpSpecLadder(eff, pick.cls, pick.spec);
      rows = (ladder ?? []).map((e) => ({ ...e, cls: pick.cls, spec: pick.spec }));
    } else {
      rows = (present(pick.cls, pick.spec)?.players ?? []).map((p) => ({ ...p, cls: pick.cls, spec: pick.spec }));
    }
  }
  rows = rows.sort((a, c) => a.rank - c.rank).slice(0, 50);
  const total = rows.length;
  if (!all) rows = rows.slice(0, SHOWN);
  const more = new URLSearchParams({ mode: bracket, ...(cls ? { classe: cls } : {}), ...(spec ? { spec } : {}), ...(all ? {} : { tout: "1" }) });

  return (
    <div className="space-y-6">
      {fallback && <p className="rounded-lg border border-info/30 bg-info/10 px-3 py-2 text-sm">{t("pvpFallback", { spec: `${specLabel(pick.spec, lang)} ${classLabel(pick.cls, lang)}`, ladder: t(`bracket_${bracket}` as "bracket_2v2") })}</p>}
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
                  {e.name} <span className="text-xs font-normal text-muted-foreground">{specLabel(e.spec, lang)} {classLabel(e.cls, lang)} · {e.realmSlug}</span>
                </span>
                <span className="score w-14 shrink-0 text-right text-lg font-bold">{e.rating}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      {total > SHOWN && (
        <Link href={`/wow/pvp?${more}`} scroll={false} className="inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
          {all ? t("pvpShowLess") : t("pvpShowAll", { n: total })}
        </Link>
      )}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <Suspense fallback={null}><ClassIcon cls={pick.cls} spec={pick.spec} size={44} /></Suspense>
          <h2 className="text-2xl font-semibold">{specLabel(pick.spec, lang)} {classLabel(pick.cls, lang)} <span className="text-base font-normal text-muted-foreground">· {t(`bracket_${eff}` as "bracket_2v2")}</span></h2>
        </div>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
          <Build bracket={eff} cls={pick.cls} spec={pick.spec} lang={lang} />
        </Suspense>
      </section>
    </div>
  );
}

/** The slow part (reads the best players' profiles, once a day per spec and ladder): it streams in under the ladder, which is already on screen. */
async function Build({ bracket, cls, spec, lang }: { bracket: PvpBracketId; cls: string; spec: string; lang: Lang }) {
  const [t, build] = await Promise.all([getTranslations("Wow"), getPvpSpecBuild(bracket, cls, spec)]);
  if (!build) return <EmptyState>{t("pvpBuildsDown")}</EmptyState>;
  return (
    <>
      <DataStamp season={build.season ? t("pvpSeason", { n: build.season }) : ""} at={build.at} />
      <p className="text-sm text-muted-foreground">{t("pvpBuildsBasis", { n: build.players })}</p>
      <TopBuildView stats={build.stats[lang === "fr" ? "fr" : "en"]} cls={cls} spec={spec} />
    </>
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
        <Shell searchParams={props.searchParams} />
      </Suspense>
      <WowSources />
    </div>
  );
}
