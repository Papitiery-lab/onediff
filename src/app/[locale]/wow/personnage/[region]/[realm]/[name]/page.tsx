/* eslint-disable @next/next/no-img-element -- Raider.io avatar */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { num, shortDate, type Lang } from "@/i18n/format";
import { getCharacter } from "@/games/wow/raiderio";
import { getArmory, getBlizzardCharacter } from "@/games/wow/blizzard";
import { goalProgress, isRegion, readGoal } from "@/games/wow/model";
import { ArmorySection } from "@/games/wow/components/armory";
import { GoalBar, WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/personnage/[region]/[realm]/[name]">) {
  const { name, realm } = await params;
  return { title: `${decodeURIComponent(name)} (${decodeURIComponent(realm)})` };
}

async function Fiche({ params, searchParams }: { params: Promise<{ region: string; realm: string; name: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ region, realm: rawRealm, name: rawName }, sp] = await Promise.all([params, searchParams]);
  if (!isRegion(region)) notFound();
  const realm = decodeURIComponent(rawRealm);
  const name = decodeURIComponent(rawName);
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  const loc = lang === "fr" ? "fr_FR" : "en_GB";
  const [rio, bliz, armory] = await Promise.all([getCharacter(region, realm, name, lang), getBlizzardCharacter(region, realm, name, loc), getArmory(region, realm, name, loc)]);
  if (rio === null && !bliz) return <EmptyState>{t("rioDown")}</EmptyState>;
  if (rio === "missing" || rio === null) {
    if (!bliz) return <EmptyState>{t("notFound", { name, realm })}</EmptyState>;
    return (
      <div className="space-y-6">
        <h1 className="text-4xl font-semibold tracking-tight">{bliz.name}</h1>
        {armory && <ArmorySection armory={armory} name={bliz.name} subtitle={[bliz.spec && `${bliz.spec} ${bliz.cls}`, bliz.race, bliz.ilvl && t("ilvl", { n: bliz.ilvl })].filter(Boolean).join(" · ")} />}
        <EmptyState>{t("noMythic", { name: bliz.name, level: bliz.level, cls: bliz.cls })}</EmptyState>
      </div>
    );
  }
  const goal = goalProgress(rio.score.all, readGoal(sp.objectif));
  const weakest = [...rio.best].sort((a, b) => a.score - b.score).slice(0, 3).map((r) => r.short);
  const meta = [rio.spec && `${rio.spec} ${rio.cls}`, rio.race, rio.ilvl && t("ilvl", { n: Math.round(rio.ilvl) }), rio.guild && `<${rio.guild}>`].filter(Boolean).join(" · ");
  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4">
        {rio.thumbnail && <img src={rio.thumbnail} alt="" width={64} height={64} className="size-16 rounded-xl border border-border" />}
        <div className="min-w-0">
          <h1 className="truncate text-4xl font-semibold tracking-tight">{rio.name}</h1>
          <p className="text-muted-foreground">
            {rio.realm} · {rio.region.toUpperCase()} · {meta}
          </p>
        </div>
      </header>

      {armory && <ArmorySection armory={armory} name={rio.name} />}

      <section className="rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-1">
          <p className="score text-5xl font-extrabold" style={rio.score.color ? { color: rio.score.color } : undefined}>
            {Math.round(rio.score.all)}
          </p>
          <p className="text-sm text-muted-foreground">
            {t("scoreOf", { season: rio.season ?? "" })}
            {rio.score.tank > 0 && ` · ${t("tank")} ${Math.round(rio.score.tank)}`}
            {rio.score.healer > 0 && ` · ${t("healer")} ${Math.round(rio.score.healer)}`}
            {rio.score.dps > 0 && ` · ${t("dps")} ${Math.round(rio.score.dps)}`}
          </p>
        </div>
        <GoalBar score={rio.score.all} goal={goal.goal} reached={goal.reached} label={t("goalLabel", { goal: goal.goal })} missing={goal.reached ? t("goalReached") : t("goalMissing", { n: goal.missing })} />
        {rio.ranks && (
          <p className="mt-4 text-sm text-muted-foreground">
            {[rio.ranks.world && t("rankWorld", { n: num(rio.ranks.world, lang) }), rio.ranks.region && t("rankRegion", { n: num(rio.ranks.region, lang) }), rio.ranks.realm && t("rankRealm", { n: num(rio.ranks.realm, lang) })].filter(Boolean).join(" · ")}
          </p>
        )}
      </section>

      {rio.best.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("bestRuns")}</h2>
          <p className="text-sm text-muted-foreground">{t("bestRunsHint")}</p>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {rio.best.map((r) => (
              <li key={r.short + r.level} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="score w-10 shrink-0 font-bold">+{r.level}</span>
                <a href={r.url} target="_blank" rel="noopener" className="min-w-0 flex-1 truncate font-medium hover:text-brand-text">
                  {r.dungeon}
                </a>
                <span className="text-xs text-mustard">{"+".repeat(Math.max(0, r.upgrades))}</span>
                {weakest.includes(r.short) && <span className="rounded-md bg-brand/15 px-2 py-0.5 text-xs font-medium text-brand-text">{t("toPush")}</span>}
                <span className="score w-14 shrink-0 text-right text-muted-foreground">{Math.round(r.score)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {rio.recent.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("recentRuns")}</h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {rio.recent.map((r) => (
              <li key={r.url + r.completedAt} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="score w-10 shrink-0 font-bold">+{r.level}</span>
                <span className="min-w-0 flex-1 truncate">{r.dungeon}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{r.completedAt && shortDate(r.completedAt, lang)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {rio.raids.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("raids")}</h2>
          <ul className="flex flex-wrap gap-2">
            {rio.raids.map((r) => (
              <li key={r.raid} className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm">
                <span className="font-semibold">{r.summary}</span> <span className="text-muted-foreground">{r.raid.replace(/-/g, " ")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <a href={rio.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-text hover:underline">
        {t("openRaiderio")} <ExternalLink className="size-3.5" aria-hidden />
      </a>
      <WowSources />
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/personnage/[region]/[realm]/[name]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <Fiche params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
