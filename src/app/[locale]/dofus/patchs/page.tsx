import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { FilterLinks } from "@/components/common/filter-links";
import { PageBand } from "@/components/common/page-band";
import { SectionTitle } from "@/components/common/section-title";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { CATALOG } from "@/games/dofus/catalog";
import { className, itemName, statLabel } from "@/games/dofus/catalog-lite";
import { StatIcon, statOfEffect } from "@/games/dofus/components/stat-icon";
import { DofusSources } from "@/games/dofus/components/sources";
import data from "@/games/dofus/data/patches.json";
import { itemIcon } from "@/games/dofus/model";
import { classVerdict, type Changed, type Mark, type Patch, type PatchChange, type Verdict } from "@/games/dofus/patch";
import { dofusSeo } from "@/games/dofus/seo";

const PATH = "/dofus/patchs";
const PATCHES = data as unknown as Patch[];
type Lang = "fr" | "en";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo(PATH, t("patchTitle"), t("patchIntro"));
}

const MARK: Record<Mark, string> = { buff: "text-success", nerf: "text-danger", change: "text-info" };
const SYMBOL: Record<Mark, string> = { buff: "▲", nerf: "▼", change: "●" };
const VERDICT: Record<Verdict, string> = { buff: "bg-success text-background", nerf: "bg-danger text-background", mixed: "border border-border", change: "border border-border text-muted-foreground" };
const ORDER: Verdict[] = ["buff", "nerf", "mixed", "change"];
const byVerdict = <T extends { v: Verdict }>(l: T[]) => [...l].sort((a, b) => ORDER.indexOf(a.v) - ORDER.indexOf(b.v));

async function Badge({ v }: { v: Verdict }) {
  const t = await getTranslations("Dofus");
  return <span className={cn("ml-auto shrink-0 rounded px-2 py-0.5 text-xs", VERDICT[v])}>{t(`patchVerdict.${v}`)}</span>;
}

async function Lines({ l }: { l: PatchChange[] }) {
  const [t, lang] = await Promise.all([getTranslations("Dofus"), getLocale() as Promise<Lang>]);
  const name = (x: PatchChange) => {
    const base = x.k === "stat" ? statLabel(CATALOG.meta, x.stat as number, lang) : t(`patchLine.${x.k}` as "patchLine.ap");
    return `${x.pieces ? `${t("pieces", { n: x.pieces })} : ` : ""}${base}${x.el ? ` (${t(`dmgEl_${x.el}` as "dmgEl_a")})` : ""}`;
  };
  return (
    <ul>
      {l.map((x, i) => (
        <li key={i} className="flex gap-2 py-0.5 text-sm">
          <span aria-hidden className={cn("w-3 shrink-0 text-center text-xs leading-5", MARK[x.m])}>{SYMBOL[x.m]}</span>
          <span className="sr-only">{t(`patchMark.${x.m}`)} :</span>
          <span className="min-w-0">
            {x.k === "stat" && statOfEffect(x.stat as number) && <StatIcon k={statOfEffect(x.stat as number)!} className="mr-1.5 align-[-3px]" />}
            {name(x)}
            {x.a != null && x.b != null && (
              <span className="ml-2 inline-block rounded bg-muted px-1.5 text-xs leading-5 tabular-nums">
                {x.a} → <b className={MARK[x.m]}>{x.b}</b>
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** One spell, item or set: icon, name, then its lines. */
function Entry({ x, img, name, href }: { x: Changed; img?: string; name: string; href?: string }) {
  return (
    <li className="grid grid-cols-[40px_minmax(0,1fr)] gap-3 border-t border-border py-3 first:border-t-0">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" width={40} height={40} loading="lazy" className="size-10 rounded-md object-contain" />
      ) : (
        <span />
      )}
      <div className="min-w-0">
        <p className="leading-snug font-semibold">{href ? <Link href={href} className="hover:underline">{name}</Link> : name}</p>
        <Lines l={x.l} />
      </div>
    </li>
  );
}

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="rounded-xl border border-border bg-card px-4 py-3">
      <summary className="cursor-pointer font-semibold">{title}</summary>
      <ul className="mt-2">{children}</ul>
    </details>
  );
}

async function Notes({ searchParams }: { searchParams: Promise<{ patch?: string }> }) {
  const [{ patch }, t, lang] = await Promise.all([searchParams, getTranslations("Dofus"), getLocale() as Promise<Lang>]);
  const p = PATCHES.find((x) => x.version === patch) ?? PATCHES[0];
  const nm = (x: { n: string; e: string }) => itemName(x, lang);
  const classes = byVerdict(CATALOG.classes.flatMap((c) => {
    const spells = byVerdict(p.spells.filter((s) => s.c === c.i));
    return spells.length ? [{ c, spells, v: classVerdict(spells) }] : [];
  }));
  const common = byVerdict(p.spells.filter((s) => s.c === 0));
  const count = (v: Verdict) => classes.filter((c) => c.v === v).length;
  const fresh = [...p.added.spells, ...p.added.items, ...p.added.sets];
  const gone = [...p.removed.spells, ...p.removed.items, ...p.removed.sets];
  return (
    <>
      <FilterLinks label={t("patchPick")} current={p.version} items={PATCHES.map((x, i) => ({ value: x.version, label: x.version, href: i === 0 ? PATH : `${PATH}?patch=${encodeURIComponent(x.version)}` }))} />
      <p className="text-sm text-muted-foreground">
        {t("patchSummary", { from: p.from, to: p.version, buff: count("buff"), nerf: count("nerf"), mixed: count("mixed") })} {t("patchSeen", { date: new Date(p.date).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) })}
      </p>
      <p className="text-xs text-muted-foreground">{t("patchLegend")}</p>

      {classes.length > 0 && (
        <nav aria-label={t("encClasses")} className="flex flex-wrap gap-1.5">
          {classes.map(({ c, v }) => (
            <a key={c.i} href={`#${c.s}`} title={className(c, lang)} className="relative grid size-11 place-items-center rounded-lg border border-border bg-card hover:border-brand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.img} alt={className(c, lang)} width={32} height={32} className="size-8 object-contain" />
              <span aria-hidden className={cn("absolute -right-1 -bottom-1 rounded-full bg-card px-1 text-[10px] leading-4", MARK[v === "mixed" ? "change" : v])}>{SYMBOL[v === "mixed" ? "change" : v]}</span>
            </a>
          ))}
        </nav>
      )}
      <ul className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {classes.map(({ c, spells, v }) => (
          <li key={c.i} id={c.s} className="min-w-0 scroll-mt-32 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-3 border-b border-border pb-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.img} alt="" width={40} height={40} className="size-10 object-contain" />
              <h2 className="min-w-0 truncate text-lg font-bold">
                <Link href={`/dofus/encyclopedie/classes/${c.s}`} className="hover:underline">{className(c, lang)}</Link>
              </h2>
              <Badge v={v} />
            </div>
            <ul>{spells.map((s) => <Entry key={s.i} x={s} img={s.img} name={nm(s)} />)}</ul>
          </li>
        ))}
      </ul>

      <div className="space-y-3">
        {(common.length > 0 || p.items.length > 0 || p.sets.length > 0 || fresh.length > 0 || gone.length > 0) && <SectionTitle>{t("patchOthers")}</SectionTitle>}
        {common.length > 0 && <Fold title={t("patchCommon", { n: common.length })}>{common.map((s) => <Entry key={s.i} x={s} img={s.img} name={nm(s)} />)}</Fold>}
        {p.items.length > 0 && <Fold title={t("patchItems", { n: p.items.length })}>{p.items.map((s) => <Entry key={s.i} x={s} img={itemIcon(s.ic)} name={nm(s)} href={CATALOG.itemById.has(s.i) ? `/dofus/encyclopedie/objets/${s.i}` : undefined} />)}</Fold>}
        {p.sets.length > 0 && <Fold title={t("patchSets", { n: p.sets.length })}>{p.sets.map((s) => <Entry key={s.i} x={s} name={nm(s)} href={CATALOG.setById.has(s.i) ? `/dofus/encyclopedie/panoplies/${s.i}` : undefined} />)}</Fold>}
        {fresh.length > 0 && <Fold title={t("patchNew", { n: fresh.length })}><li className="text-sm leading-relaxed">{fresh.map(nm).join(", ")}</li></Fold>}
        {gone.length > 0 && <Fold title={t("patchGone", { n: gone.length })}><li className="text-sm leading-relaxed">{gone.map(nm).join(", ")}</li></Fold>}
      </div>
    </>
  );
}

/** What each game update changed, class by class. The page exists from the first patch our snapshots have seen. */
export default async function DofusPatchesPage({ searchParams }: PageProps<"/[locale]/dofus/patchs">) {
  if (PATCHES.length === 0) notFound();
  const t = await getTranslations("Dofus");
  return (
    <section className="space-y-5">
      <PageBand tone="dofus" title={t("patchTitle")} />
      <p className="max-w-2xl text-muted-foreground">{t("patchIntro")}</p>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Notes searchParams={searchParams as Promise<{ patch?: string }>} />
      </Suspense>
      <DofusSources />
    </section>
  );
}
