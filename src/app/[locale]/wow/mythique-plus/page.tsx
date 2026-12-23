/* eslint-disable @next/next/no-img-element -- Raider.io dungeon icons */
import { MplusDungeonTips } from "@/games/wow/components/mplus-dungeon-tips";
import { autoSeo } from "@/core/site/seo";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { seasonLabel } from "@/games/wow/season-label";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { clock, shortDate, type Lang } from "@/i18n/format";
import { getAffixes, getLevels, getSeason, getTopRuns } from "@/games/wow/raiderio";
import { DEFAULT_GOAL, characterPath, isRegion, type WowRegion } from "@/games/wow/model";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return autoSeo("/wow/mythique-plus", (await getTranslations("Wow"))("mythicTitle"));
}

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const CARD = "rounded-xl border border-border bg-card";

async function Affixes() {
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  const data = await getAffixes("eu", lang);
  if (!data || data.affixes.length === 0) return <p className="text-sm text-muted-foreground">{t("affixesDown")}</p>;
  return (
    <ul className="flex flex-wrap gap-2" aria-label={t("affixesTitle")}>
      {data.affixes.map((a) => (
        <li key={a.id}>
          <details className="group rounded-lg border border-border bg-card">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-2.5 py-1.5 text-sm font-medium">
              {a.icon && <img src={`https://render.worldofwarcraft.com/us/icons/56/${a.icon}.jpg`} alt="" width={28} height={28} className="size-7 rounded-md" />}
              {a.name}
            </summary>
            <p className="max-w-xs px-3 pb-2.5 text-xs text-muted-foreground">{a.description}</p>
          </details>
        </li>
      ))}
    </ul>
  );
}

async function Levels({ region }: { region: WowRegion }) {
  const [t, season] = await Promise.all([getTranslations("Wow"), getSeason()]);
  const data = season ? await getLevels(season.slug, region) : null;
  if (!data || data.levels.length === 0) return <p className="text-sm text-muted-foreground">{t("levelsDown")}</p>;
  return (
    <div className="space-y-3">
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {data.levels.map((l) => {
          const goal = Math.abs(l.score - DEFAULT_GOAL) < 60;
          return (
            <li key={l.key} className={`${CARD} p-3 ${goal ? "border-brand" : ""}`}>
              <p className="text-xs text-muted-foreground">{t(`level_${l.key}` as "level_keystoneMyth")}</p>
              <p className="score text-2xl font-bold">{l.score}</p>
              {goal && <p className="text-xs font-medium text-brand-text">{t("yourGoal")}</p>}
            </li>
          );
        })}
      </ol>
      {data.top.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {data.top.map((p) => t("topScore", { top: `${(100 - Number(p.key.slice(1)) / 10).toFixed(1).replace(/\.0$/, "")}`, score: p.score })).join(" · ")}
        </p>
      )}
    </div>
  );
}

async function DungeonFilter({ searchParams }: { searchParams: SP }) {
  const [t, season, sp, lang] = await Promise.all([getTranslations("Wow"), getSeason(), searchParams, getLocale()]);
  if (!season || season.dungeons.length === 0) return null;
  const on = one(sp.donjon);
  const href = (slug: string) => `/wow/mythique-plus${slug ? `?donjon=${slug}` : ""}`;
  const tile = "relative flex h-16 min-w-24 items-end justify-center overflow-hidden rounded-lg border-2 bg-muted text-sm font-extrabold tracking-wide text-foreground transition";
  return (
    <ul className="flex gap-2 overflow-x-auto pb-1" aria-label={t("dungeonsSeason", { season: seasonLabel(season.name, lang) })}>
      <li className="shrink-0">
        <Link href={href("")} className={`${tile} ${!on ? "border-info" : "border-border opacity-80 hover:opacity-100"}`}>
          <span className="mb-1.5">{t("allDungeons")}</span>
        </Link>
      </li>
      {season.dungeons.map((d) => (
        <li key={d.slug} className="shrink-0">
          <Link href={href(d.slug)} title={d.name} aria-label={d.name} className={`${tile} ${on === d.slug ? "border-info" : "border-border opacity-80 hover:opacity-100"}`}>
            {(d.image ?? d.icon) && <img src={(d.image ?? d.icon)!} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />}
            <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" aria-hidden />
            <span className="relative mb-1.5 text-white [text-shadow:0_1px_4px_#000]">{d.short}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function DungeonTips({ searchParams }: { searchParams: SP }) {
  return <MplusDungeonTips picked={one((await searchParams).donjon)} />;
}

/** The region comes from the address: read inside the Suspense so the rest of the page can be prepared in advance. */
async function LevelsFor({ searchParams }: { searchParams: SP }) {
  const r = one((await searchParams).region).toLowerCase();
  return <Levels region={isRegion(r) ? r : "eu"} />;
}

async function Runs({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [t, lang, season] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>, getSeason()]);
  const r = one(sp.region).toLowerCase();
  const region: WowRegion = isRegion(r) ? r : "eu";
  const dungeon = one(sp.donjon);
  const page = Math.max(0, Number(one(sp.page)) || 0);
  if (!season) return <EmptyState>{t("rioDown")}</EmptyState>;
  const runs = await getTopRuns(season.slug, region, dungeon, page);
  const q = (o: Record<string, string>) => `/wow/mythique-plus?${new URLSearchParams({ region, ...(dungeon ? { donjon: dungeon } : {}), ...o })}`;
  const chip = (on: boolean) => `inline-flex min-h-11 items-center rounded-lg border px-3 py-1.5 text-sm ${on ? "border-info bg-info/15 font-semibold" : "border-border hover:border-info/60"}`;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{t("topRuns")}</h2>
      {!runs ? (
        <EmptyState>{t("rioDown")}</EmptyState>
      ) : runs.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("lootNone")}</p>
      ) : (
        <ol className={`${CARD} divide-y divide-border px-3 sm:px-4`}>
          {runs.map((run) => (
            <li key={`${run.rank}-${run.completedAt}`} className="grid gap-x-4 gap-y-1 py-3 text-sm sm:grid-cols-[3rem_1fr_auto] sm:items-center">
              <span className="score font-bold text-muted-foreground">#{run.rank}</span>
              <span className="min-w-0">
                <span className="font-semibold">
                  +{run.level} {run.dungeon}
                </span>
                <span className="ml-2 text-xs text-muted-foreground">
                  {clock(run.clearMs / 1000)} / {clock(run.timerMs / 1000)}
                  {run.completedAt && ` · ${shortDate(run.completedAt, lang)}`}
                </span>
                <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                  {run.roster.map((m) => (
                    <Link key={`${m.name}-${m.realmSlug}`} href={characterPath({ region: isRegion(m.region) ? m.region : region, realm: m.realmSlug, name: m.name })} className="inline-flex items-center gap-1 hover:text-brand-text hover:underline">
                      <Suspense fallback={null}><ClassIcon cls={m.cls} spec={m.spec} size={18} /></Suspense>
                      {m.name}
                    </Link>
                  ))}
                </span>
              </span>
              <span className="score text-right font-bold sm:text-base">{Math.round(run.score)}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="flex gap-2">
        {page > 0 && (
          <Link href={q({ page: String(page - 1) })} className={chip(false)}>
            ←
          </Link>
        )}
        {runs && runs.length >= 20 && (
          <Link href={q({ page: String(page + 1) })} className={chip(false)}>
            →
          </Link>
        )}
      </div>
    </section>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/wow/mythique-plus">) {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("mythicTitle")}</h1>
      </header>
      <Suspense fallback={<div className="h-16 animate-pulse rounded-xl bg-muted/60" />}>
        <DungeonFilter searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Runs searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <DungeonTips searchParams={searchParams} />
      </Suspense>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted-foreground">{t("affixesTitle")}</h2>
        <Suspense fallback={<div className="h-12 animate-pulse rounded-xl bg-muted/60" />}>
          <Affixes />
        </Suspense>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("levelsTitle")}</h2>
        <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted/60" />}>
          <LevelsFor searchParams={searchParams} />
        </Suspense>
      </section>
      <WowSources />
    </div>
  );
}
