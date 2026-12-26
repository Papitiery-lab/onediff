import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { PageSources } from "@/components/common/page-sources";
import { num } from "@/i18n/format";
import { getLocale } from "next-intl/server";
import { classLabel, specLabel } from "@/games/wow/classes";
import { popularGear, popularTalents, type RankedPlayer } from "@/games/wow/builds";
import { LoadoutSection } from "@/games/wow/components/loadout-section";
import { TopBuildView } from "@/games/wow/components/top-build-view";
import { getRaidSpecBuild, getZoneTops } from "@/games/wow/raid-builds";
import { defaultZone, distinctPlayers, realmSlug } from "@/games/wow/raid-sample";
import { IconImg } from "@/games/wow/components/icon-img";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { seasonLabel } from "@/games/wow/season-label";
import { getCurrentExpansion } from "@/games/wow/blizzard";
import { blizzardLocale } from "@/games/wow/blizzard-locale";
import { WCL, getClasses, getSpecConsumables, getZones, hasWclKey, rankedZones, type WclClass, type WclZone } from "@/games/wow/wcl";

export async function generateMetadata() {
  return autoSeo("/wow/guides/builds", (await getTranslations("Wow"))("buildsTitle"));
}

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const CARD = "rounded-xl border border-border bg-card";
const HEALER_SPECS = new Set(["holy", "restoration", "mistweaver", "preservation", "discipline"]);
const chip = (on: boolean) => `flex min-h-11 shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${on ? "border-info bg-info/15 font-semibold" : "border-border hover:border-info/60"}`;
const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** French names of the zones (raids and dungeons): the journal gives the same ids in both languages, matched here by English name. A zone the journal does not know keeps its English name. */
async function zoneNames(lang: string): Promise<(name: string) => string> {
  if (lang !== "fr") return (n) => seasonLabel(n, lang);
  const [en, fr] = await Promise.all([getCurrentExpansion("en_GB"), getCurrentExpansion("fr_FR")]);
  const map = new Map<string, string>();
  if (en && fr) for (const k of ["raids", "dungeons"] as const) for (const e of en[k]) { const f = fr[k].find((x) => x.id === e.id); if (f) map.set(norm(e.name), f.name); }
  return (n) => map.get(norm(n)) ?? seasonLabel(n, lang).replace(/Mythic\+/g, "Mythique+");
}

async function Loadout({ who }: { who: { region: string; realmSlug: string; name: string }[] }) {
  return <LoadoutSection who={who.filter((w) => w.realmSlug)} locale={await blizzardLocale()} />;
}

async function ConsumablesBlock({ cls, spec, zone, metric }: { cls: WclClass; spec: WclClass["specs"][number]; zone: WclZone; metric: "dps" | "hps" }) {
  // Reading the fights' auras does not work online yet (always "too few readable fights"): hidden until WCL_CONSUMABLES=1 is set to test it (the reason is logged as [wcl-consumables]).
  if (process.env.WCL_CONSUMABLES !== "1") return null;
  const t = await getTranslations("Wow");
  // The first boss may have too few readable logs for a spec (tanks especially): try the next two before giving up, and say so.
  let c = null;
  for (const e of zone.encounters.slice(0, 3)) {
    c = await getSpecConsumables(e.id, cls.slug, spec.slug, metric);
    if (c && c.kinds.length > 0) break;
  }
  if (!c || c.kinds.length === 0) {
    return (
      <section className="space-y-1">
        <h2 className="text-lg font-semibold">{t("consumablesTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("consumablesNone")}</p>
      </section>
    );
  }
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{t("consumablesTitle")}</h2>
      <p className="text-xs text-muted-foreground">{t("consumablesNote", { n: c.players })}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {c.kinds.map((k) => (
          <div key={k.kind} className={`${CARD} space-y-1.5 p-3`}>
            <h3 className="text-sm font-semibold">{t(`consumable_${k.kind}` as "consumable_flask")}</h3>
            <ul className="space-y-1 text-sm">
              {k.items.map((x, i) => (
                <li key={x.id} className="flex items-center justify-between gap-2">
                  <a href={`https://www.wowhead.com/spell=${x.id}`} target="_blank" rel="noopener" className={`flex min-w-0 items-center gap-2 hover:underline ${i === 0 ? "font-semibold" : "text-muted-foreground"}`}>
                    <IconImg src={x.icon ? `https://render.worldofwarcraft.com/us/icons/56/${x.icon}.jpg` : null} label={x.name} short="" size={24} />
                    <span className="truncate">{x.name}</span>
                  </a>
                  <span className="score shrink-0">{Math.round(x.share * 100)} %</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

async function Results({ cls, spec, zone, zoneLabel }: { cls: WclClass; spec: WclClass["specs"][number]; zone: WclZone; zoneLabel: string }) {
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<"fr" | "en">]);
  const metric = HEALER_SPECS.has(spec.slug.toLowerCase()) ? "hps" : "dps";
  const encounters = zone.encounters.map((e) => e.id);
  const lists = await getZoneTops(encounters, cls.slug, spec.slug, metric);
  const players: RankedPlayer[] = lists.flatMap((l) => (l ?? []).slice(0, 25));
  if (lists.every((l) => l === null)) return <EmptyState>{t("wclDown")}</EmptyState>;
  if (players.length === 0) return <EmptyState>{t("buildsNone")}</EmptyState>;
  const build = await getRaidSpecBuild(encounters, { slug: cls.slug, name: cls.name }, { slug: spec.slug, name: spec.name }, metric);
  const talents = popularTalents(players, 24);
  const gear = popularGear(players);
  const best = distinctPlayers([...players].sort((a, b) => b.amount - a.amount)).slice(0, 10);
  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">{t("buildsBasis", { n: players.length, zone: zoneLabel })}</p>
      {build && <TopBuildView stats={build.stats[lang]} cls={cls.name} spec={spec.name} />}
      {/* The profiles could not be read: what the rankings alone say. */}
      {!build && talents.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("buildsTalents")}</h2>
          <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {talents.map((x) => (
              <li key={x.id || x.name} className="space-y-0.5">
                <div className="flex justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{x.name}</span>
                  <span className="score text-muted-foreground">{Math.round(x.share * 100)} %</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(3, x.share * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!build && <Suspense fallback={null}>
        <Loadout who={best.map((p) => ({ region: p.region.toLowerCase() || "eu", realmSlug: realmSlug(p.server), name: p.name }))} />
      </Suspense>}
      {!build && gear.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("buildsGear")}</h2>
          <ul className={`${CARD} divide-y divide-border px-3 sm:px-4`}>
            {gear.map((g) => (
              <li key={g.slot} className="grid gap-x-4 gap-y-0.5 py-2.5 text-sm sm:grid-cols-[9rem_1fr]">
                <span className="text-muted-foreground">{t(`slot_${g.slot}` as "slot_head")}</span>
                <span className="flex flex-wrap gap-x-4 gap-y-0.5">
                  {g.items.map((i, k) => (
                    <span key={i.id || i.name} className={k === 0 ? "font-semibold" : "text-muted-foreground"}>
                      {i.name} <span className="score text-xs">{Math.round(i.share * 100)} %{i.itemLevel ? ` · ${i.itemLevel}` : ""}</span>
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Suspense fallback={null}>
        <ConsumablesBlock cls={cls} spec={spec} zone={zone} metric={metric} />
      </Suspense>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">{t("buildsBest")}</h2>
        <ol className={`${CARD} divide-y divide-border px-3 sm:px-4`}>
          {best.map((p, i) => (
            <li key={`${p.name}-${i}`} className="flex items-center gap-3 py-2 text-sm">
              <span className="score w-6 text-muted-foreground">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
              <span className="hidden truncate text-muted-foreground sm:block">{[p.server, p.region].filter(Boolean).join(" · ")}</span>
              <span className="score">{num(p.amount, lang)}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

async function Builder({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale()]);
  if (!hasWclKey()) return <EmptyState>{t("wclNoKey")}</EmptyState>;
  const [classes, allZones] = await Promise.all([getClasses(), getZones()]);
  if (!classes || !allZones || allZones.length === 0) return <EmptyState>{t("wclDown")}</EmptyState>;
  // Only the zones that already have rankings: the newest one is often announced and empty.
  const zones = await rankedZones(allZones);
  if (!zones) return <EmptyState>{t("wclDown")}</EmptyState>;
  if (zones.length === 0) return <EmptyState>{t("buildsNone")}</EmptyState>;
  const cls = classes.find((c) => c.slug === one(sp.classe)) ?? null;
  const spec = cls?.specs.find((s) => s.slug === one(sp.spec)) ?? cls?.specs[0] ?? null;
  const zoneName = await zoneNames(lang);
  const zone = zones.find((z) => String(z.id) === one(sp.zone)) ?? defaultZone(zones) ?? zones[0];
  const href = (o: Record<string, string>) => `/wow/guides/builds?${new URLSearchParams({ ...(cls ? { classe: cls.slug } : {}), ...(spec ? { spec: spec.slug } : {}), zone: String(zone.id), ...o })}`;
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("buildsClass")}>
          {classes.map((c) => (
            <Link key={c.slug} href={`/wow/guides/builds?${new URLSearchParams({ classe: c.slug, zone: String(zone.id) })}`} title={classLabel(c.name, lang)} aria-label={classLabel(c.name, lang)} aria-current={c.slug === cls?.slug ? "true" : undefined} className={`flex size-11 items-center justify-center rounded-lg border ${c.slug === cls?.slug ? "border-info bg-info/15" : "border-border hover:border-info/60"}`}>
              <Suspense fallback={null}><ClassIcon cls={c.name} size={32} /></Suspense>
            </Link>
          ))}
        </div>
        {cls && (
          <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label={t("buildsSpec")}>
            {cls.specs.map((s) => (
              <Link key={s.slug} href={href({ spec: s.slug })} className={chip(s.slug === spec?.slug)}>
                <Suspense fallback={null}><ClassIcon cls={cls.name} spec={s.name} size={24} /></Suspense>
                {specLabel(s.name, lang)}
              </Link>
            ))}
          </div>
        )}
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label={t("buildsZone")}>
          {zones.map((z) => (
            <Link key={z.id} href={href({ zone: String(z.id) })} className={chip(z.id === zone.id)}>
              {zoneName(z.name)}
            </Link>
          ))}
        </div>
      </div>
      {!cls || !spec ? (
        <EmptyState>{t("buildsPick")}</EmptyState>
      ) : (
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
          <Results cls={cls} spec={spec} zone={zone} zoneLabel={zoneName(zone.name)} />
        </Suspense>
      )}
    </div>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/wow/guides/builds">) {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("buildsTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("buildsIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/60" />}>
        <Builder searchParams={searchParams} />
      </Suspense>
      <PageSources>
        {t("sourceWcl")}{" "}
        <a href={WCL} target="_blank" rel="noopener" className="underline">
          Warcraft Logs
        </a>
      </PageSources>
    </div>
  );
}
