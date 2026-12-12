import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Link, redirect } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { factionOf, tx } from "@/games/dow4/data";
import { BUILDING_KINDS, COST_BRACKETS, ROLES, buildingsOf, commandersOf, costBracket, entryByName, entryHref, unitsOf, type BuildingKind, type CostBracket, type Entry, type RoleId } from "@/games/dow4/codex";
import { FactionTabs } from "@/games/dow4/components/faction-tabs";
import { YouTubeEmbed } from "@/games/aoe4/components/youtube-embed";
import { TRAILERS } from "@/games/dow4/trailers";
import { FilterIcon } from "@/games/dow4/components/filter-icons";
import { EntryArt } from "@/games/dow4/components/entry-art";
import { MetabotCredit, TierBadge, Unsure, VersionBadge, costParts, hpShort, isUncertain } from "@/games/dow4/components/entry-ui";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Dow4"), getLocale()]);
  return seoMetadata({ path: "/dow4/encyclopedie", locale, title: t("encMetaTitle"), description: t("encMetaText") });
}

const PATH = "/dow4/encyclopedie";
type Kind = "unit" | "commander" | "building";
const KINDS: Kind[] = ["unit", "commander", "building"];
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const ROLE_KEY: Record<RoleId, "roleLine" | "roleMelee" | "roleRanged" | "roleHarass" | "roleArmor" | "roleSupport" | "roleUltimate"> = { line: "roleLine", melee: "roleMelee", ranged: "roleRanged", harass: "roleHarass", armor: "roleArmor", support: "roleSupport", ultimate: "roleUltimate" };
const BK_KEY: Record<BuildingKind, "bkHq" | "bkProduction" | "bkEconomy" | "bkDefense" | "bkTech"> = { hq: "bkHq", production: "bkProduction", economy: "bkEconomy", defense: "bkDefense", tech: "bkTech" };
const COST_KEY: Record<CostBracket, "costLow" | "costMid" | "costHigh" | "costUnknown"> = { low: "costLow", mid: "costMid", high: "costHigh", unknown: "costUnknown" };

async function Dow4EncyclopediaContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const [t, lang] = await Promise.all([getTranslations("Dow4"), getLocale() as Promise<Lang>]);
  const f = factionOf(one(sp.faction));
  // Old links (?unit=Name) lead to the unit's own page.
  const legacy = one(sp.unit);
  if (legacy) {
    const e = entryByName(legacy, f.id);
    if (e) redirect({ href: entryHref(e), locale: lang });
  }
  const kind: Kind = KINDS.includes(one(sp.kind) as Kind) ? (one(sp.kind) as Kind) : "unit";
  const role = ROLES.find((r) => r === one(sp.role));
  const bk = BUILDING_KINDS.find((r) => r === one(sp.bk));
  const cost = COST_BRACKETS.find((r) => r === one(sp.cost));
  const q = (one(sp.q) ?? "").trim().slice(0, 40);
  const producers = buildingsOf(f.id).filter((b) => b.produces.some((id) => unitsOf(f.id).some((u) => u.id === id)));
  const building = producers.find((b) => b.id === one(sp.building));

  const base = { faction: f.id, kind: kind === "unit" ? undefined : kind, role, building: building?.id, cost, bk, q: q || undefined };
  const href = (change: Record<string, string | undefined>) => withParams(PATH, base, change);

  const entries: Entry[] =
    kind === "unit"
      ? unitsOf(f.id).filter((u) => (!role || u.role === role) && (!building || building.produces.includes(u.id)) && (!cost || costBracket(u) === cost))
      : kind === "commander"
        ? commandersOf(f.id)
        : buildingsOf(f.id).filter((b) => !bk || b.bk === bk);
  const shown = q ? entries.filter((e) => fold(e.name).includes(fold(q)) || e.aka?.some((a) => fold(a).includes(fold(q)))) : entries;
  const style = { "--c": f.color, "--g": f.glow } as React.CSSProperties;
  const count = { unit: t("countUnit", { n: shown.length }), commander: t("countCommander", { n: shown.length }), building: t("countBuilding", { n: shown.length }) }[kind];
  const kindLabel: Record<Kind, string> = { unit: t("kindUnit"), commander: t("kindCommander"), building: t("kindBuilding") };

  return (
    <div className="space-y-6" style={style}>
      <h1 className="border-l-[6px] border-brand pl-3 text-4xl font-extrabold tracking-tight uppercase">
        {t("encTitle")} <span className="text-(--c)">{f.name}</span>
      </h1>
      <p className="text-sm text-muted-foreground">{t("encSmall")}</p>
      <FactionTabs path={PATH} current={f.id} />
      <section className="max-w-xl space-y-2" aria-label={t("trailerTitle")}>
        <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">{t("trailerTitle", { faction: f.name })}</h2>
        <YouTubeEmbed id={TRAILERS[f.id].id} title={TRAILERS[f.id].title} playLabel={t("trailerPlay")} />
      </section>
      <FilterLinks label={t("encKindLabel")} current={kind} wrap items={KINDS.map((k) => ({ value: k, label: kindLabel[k], href: withParams(PATH, { faction: f.id }, { kind: k === "unit" ? undefined : k }) }))} />

      <div className="space-y-1">
        {kind === "unit" && (
          <>
            <FilterLinks label={t("filterRole")} current={role ?? ""} wrap items={[{ value: "", label: `${t("filterRole")} : ${t("filterAll")}`, href: href({ role: undefined }), icon: <FilterIcon id="all" /> }, ...ROLES.map((r) => ({ value: r, label: t(ROLE_KEY[r]), href: href({ role: r }), icon: <FilterIcon id={r} /> }))]} />
            <FilterLinks label={t("filterBuilding")} current={building?.id ?? ""} wrap items={[{ value: "", label: `${t("filterBuilding")} : ${t("filterAll")}`, href: href({ building: undefined }), icon: <FilterIcon id="all" /> }, ...producers.map((b) => ({ value: b.id, label: b.name, href: href({ building: b.id }), icon: <FilterIcon id={b.bk} /> }))]} />
            <FilterLinks label={t("filterCost")} current={cost ?? ""} wrap items={[{ value: "", label: `${t("filterCost")} : ${t("filterAll")}`, href: href({ cost: undefined }), icon: <FilterIcon id="all" /> }, ...COST_BRACKETS.map((c) => ({ value: c, label: t(COST_KEY[c]), href: href({ cost: c }), icon: <FilterIcon id={c} /> }))]} />
            <p className="px-1 text-xs text-muted-foreground">{t("costHint")}</p>
          </>
        )}
        {kind === "building" && (
          <FilterLinks label={t("filterKindBuilding")} current={bk ?? ""} wrap items={[{ value: "", label: `${t("filterKindBuilding")} : ${t("filterAll")}`, href: href({ bk: undefined }), icon: <FilterIcon id="all" /> }, ...BUILDING_KINDS.map((k) => ({ value: k, label: t(BK_KEY[k]), href: href({ bk: k }), icon: <FilterIcon id={k} /> }))]} />
        )}
      </div>

      <form action={PATH} className="flex flex-wrap items-center gap-2" role="search">
        <input type="hidden" name="faction" value={f.id} />
        {kind !== "unit" && <input type="hidden" name="kind" value={kind} />}
        {role && <input type="hidden" name="role" value={role} />}
        {building && <input type="hidden" name="building" value={building.id} />}
        {cost && <input type="hidden" name="cost" value={cost} />}
        {bk && <input type="hidden" name="bk" value={bk} />}
        <input name="q" defaultValue={q} maxLength={40} aria-label={t("searchLabel")} placeholder={t("searchPlaceholder")} className="h-11 min-w-0 flex-1 border border-border bg-card px-3 text-sm sm:max-w-xs" />
        <p className="text-sm text-muted-foreground">{count}</p>
      </form>

      {shown.length === 0 ? (
        <p className="border border-border bg-card p-4 text-sm text-muted-foreground">{t("noResult")}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {await Promise.all(
            shown.map(async (e) => {
              const parts = costParts(e.cost, t);
              return (
                <li key={e.id}>
                  <Link
                    href={entryHref(e)}
                    className="relative flex h-full min-h-20 flex-col gap-1.5 overflow-hidden border border-border bg-card px-3.5 py-3 transition-transform hover:translate-x-0.5 hover:border-(--c) [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]"
                  >
                    <EntryArt entry={e} className="-mx-3.5 -mt-3 mb-1 w-[calc(100%+1.75rem)] border-0 border-b" />
                    <span className="flex items-center gap-2">
                      {e.tier && <TierBadge tier={e.tier} />}
                      <b className="min-w-0 flex-1 font-semibold">{e.name}</b>
                      <VersionBadge ver={e.ver} />
                    </span>
                    <span className="text-xs text-muted-foreground">{tx(e.label, lang)}</span>
                    {(e.hp || parts.length > 0) && (
                      <span className="mt-auto flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-xs">
                        {e.hp && <span>{t("statHp")} {hpShort(e.hp)}{isUncertain(e, "hp") && <Unsure />}</span>}
                        {parts.length > 0 && <span>{parts.join(" · ")}{isUncertain(e, "cost") && <Unsure />}</span>}
                      </span>
                    )}
                  </Link>
                </li>
              );
            }),
          )}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">{t("gap")}</p>
      <MetabotCredit />
    </div>
  );
}

export default function Dow4Encyclopedia({ searchParams }: PageProps<"/[locale]/dow4/encyclopedie">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Dow4EncyclopediaContent searchParams={searchParams} />
    </Suspense>
  );
}
