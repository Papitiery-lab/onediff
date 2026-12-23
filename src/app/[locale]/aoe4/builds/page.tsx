import { pick } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import { Suspense } from "react";
import { Eye } from "lucide-react";
import { listBuildsWide } from "@/games/aoe4/aoe4guides/client";
import { CIVS, civCodeLabel, isCivCode, mapLabel, type CivCode } from "@/games/aoe4/aoe4guides/civs";
import { formatSeconds } from "@/games/aoe4/aoe4guides/rich-text";
import { buildStyle, isStyleId, STYLES, styleLabel, styleOf, type StyleId } from "@/games/aoe4/aoe4guides/styles";
import type { BuildOrder } from "@/games/aoe4/aoe4guides/types";
import { CivPicker } from "@/games/aoe4/components/civ-picker";
import { CivFlag } from "@/games/aoe4/components/civ-flag";
import { SourceCredit } from "@/games/aoe4/components/rich-text";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LocalCombobox } from "@/components/common/local-combobox";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations, useLocale } from "next-intl";
import type { Lang } from "@/i18n/format";
import { intlLocale } from "@/i18n/format";

export const generateMetadata = () => seoPage("builds", "/aoe4/builds");

const VISIBLE = 12;

type Search = { civ?: string; style?: string; auteur?: string; tri?: string; saison?: string; carte?: string };
// The three orders aoe4guides offers (Martin, 23/12): ours first by default, then the most opened, then the newest.
const SORTS = ["recommandes", "vus", "recents"] as const;
type Sort = (typeof SORTS)[number];
const isSort = (v: unknown): v is Sort => (SORTS as readonly string[]).includes(v as string);

const authorOf = (b: BuildOrder) => (b.creatorName ?? b.author ?? "").trim();

type Filters = { civ?: CivCode; styles: StyleId[]; author?: string; sort: Sort; season?: string; map?: string };

function href(f: Filters) {
  const q = new URLSearchParams();
  if (f.sort !== "recommandes") q.set("tri", f.sort);
  if (f.civ) q.set("civ", f.civ);
  if (f.styles.length) q.set("style", f.styles.join(","));
  if (f.author) q.set("auteur", f.author);
  if (f.season) q.set("saison", f.season);
  if (f.map) q.set("carte", f.map);
  const s = q.toString();
  return s ? `/aoe4/builds?${s}` : "/aoe4/builds";
}

const toggle = (list: StyleId[], id: StyleId) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

function Swatch({ id, className }: { id: StyleId; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-3 shrink-0", styleOf(id).swatch, className)} />;
}

function BuildRow({ b }: { b: BuildOrder }) {
  const lang = useLocale() as Lang;
  const t = useTranslations("Aoe4BuildsPage");
  const style = buildStyle(b);
  const feudal = b.ageTimings?.feudal;
  const castle = b.ageTimings?.castle;
  return (
    <Link
      href={`/aoe4/builds/${b.id}`}
      className="grid gap-1 py-3 transition-colors hover:text-brand-text sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6"
    >
      <span className="flex min-w-0 items-center gap-3">
        <CivFlag code={b.civ} className="h-6" />
        <span className="min-w-0">
          <span className="block truncate font-medium">{b.title}</span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Swatch id={style} />
            {/* The season a build was written for: the best rated ones can be several seasons old. */}
            {[styleLabel(style, lang), mapLabel(b.map), b.author && t("by", { author: b.author }), /\d+/.test(b.season ?? "") && `${t("season")} ${b.season!.match(/\d+/)![0]}`].filter(Boolean).join(" · ")}
          </span>
        </span>
      </span>
      <span className="flex gap-4 pl-11 text-xs text-muted-foreground tabular-nums sm:pl-0">
        {feudal && <span>{t("feudal")}{" "}{formatSeconds(feudal.t)}</span>}
        {castle && <span>{t("castle")}{" "}{formatSeconds(castle.t)}</span>}
        <span className="inline-flex items-center gap-1">
          <Eye className="size-3.5" aria-hidden />
          {b.views.toLocaleString(intlLocale(lang))}
          <span className="sr-only">{t("views")}</span>
        </span>
      </span>
    </Link>
  );
}

async function Builds({ searchParams }: { searchParams: Promise<Search> }) {
  const lang = (await getLocale()) as Lang;
  const tr = await getTranslations("Aoe4BuildsPage");
  const sp = await searchParams;
  const civ = isCivCode(sp.civ) ? sp.civ : undefined;
  const styles = (sp.style ?? "").split(",").filter(isStyleId);
  const all = await listBuildsWide(civ);
  const authorCounts = new Map<string, number>();
  for (const b of all) if (authorOf(b)) authorCounts.set(authorOf(b), (authorCounts.get(authorOf(b)) ?? 0) + 1);
  const authors = [...authorCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 16);
  const author = sp.auteur && authorCounts.has(sp.auteur) ? sp.auteur : undefined;
  const byStyle = styles.length ? all.filter((b) => styles.includes(buildStyle(b))) : all;
  const sort = isSort(sp.tri) ? sp.tri : "recommandes";
  // Season and map (Martin, 23/12): only the values the loaded builds carry, the newest seasons first.
  const seasonNo = (x: string) => Number(x.match(/\d+/)?.[0] ?? 0);
  const seasons = [...new Set(all.map((b) => b.season).filter((x): x is string => !!x))].sort((a, b) => seasonNo(b) - seasonNo(a)).slice(0, 6);
  const maps = [...new Set(all.map((b) => b.map).filter((x): x is string => !!x))].sort();
  const season = seasons.find((x) => x === sp.saison);
  const map = maps.find((x) => x === sp.carte);
  const cur: Filters = { civ, styles, author, sort, season, map };
  const filtered = byStyle.filter((b) => (!author || authorOf(b) === author) && (!season || b.season === season) && (!map || b.map === map));
  const builds = sort === "vus" ? [...filtered].sort((a, b) => b.views - a.views)
    : sort === "recents" ? [...filtered].sort((a, b) => (b.timeCreated?._seconds ?? 0) - (a.timeCreated?._seconds ?? 0))
    : filtered;
  const counts = new Map<StyleId, number>();
  for (const b of all) counts.set(buildStyle(b), (counts.get(buildStyle(b)) ?? 0) + 1);
  const civs = (Object.keys(CIVS) as CivCode[]).sort((a, b) => civCodeLabel(a, lang).localeCompare(civCodeLabel(b, lang), lang));
  const [visible, rest] = [builds.slice(0, VISIBLE), builds.slice(VISIBLE)];

  const t = await getTranslations("Aoe4Builds");
  return (
    <>
      <LocalCombobox
        label={t("searchLabel")}
        placeholder={t("searchPlaceholder")}
        options={all.map((b) => ({
          value: b.id,
          label: b.title.replace(/\s+/g, " ").trim(),
          aliases: b.author ? [b.author] : [],
          detail: [civCodeLabel(b.civ, lang), b.author].filter(Boolean).join(" · "),
          href: `/aoe4/builds/${b.id}`,
        }))}
        className="max-w-xl"
        inputClassName="h-11 rounded-xl border border-border bg-card px-4 text-base sm:text-sm"
      />
      <CivPicker
        label={tr("civilization")}
        all={{ label: "Toutes", href: href({ ...cur, civ: undefined }), active: !civ }}
        choices={civs.map((c) => ({ key: c, slug: CIVS[c].slug, label: civCodeLabel(c, lang), href: href({ ...cur, civ: c }), active: civ === c }))}
      />

      <nav aria-label={tr("style")} className="flex flex-wrap gap-1.5">
        {STYLES.map((s) => {
          const on = styles.includes(s.id);
          const n = counts.get(s.id) ?? 0;
          return (
            <Link
              key={s.id}
              href={href({ ...cur, styles: toggle(styles, s.id) })}
              rel="nofollow"
              aria-pressed={on}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm transition-colors",
                on ? "border-info bg-info/10 text-foreground" : "border-border text-muted-foreground hover:text-foreground",
                n === 0 && !on && "opacity-50",
              )}
            >
              <Swatch id={s.id} />
              {styleLabel(s.id, lang)}
              <span className="text-xs tabular-nums text-muted-foreground">{n}</span>
            </Link>
          );
        })}
      </nav>

      {authors.length > 1 && (
        <nav aria-label={t("author")} className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm text-muted-foreground">{t("author")}</span>
          <Link
            href={href({ ...cur, author: undefined })}
            rel="nofollow"
            aria-current={!author ? "page" : undefined}
            className={cn("inline-flex h-8 items-center rounded-lg border px-3 text-sm transition-colors", !author ? "border-info bg-info/10" : "border-border text-muted-foreground hover:text-foreground")}
          >
            {t("allAuthors")}
          </Link>
          {authors.map(([name, n]) => (
            <Link
              key={name}
              href={href({ ...cur, author: name })}
              rel="nofollow"
              aria-current={author === name ? "page" : undefined}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors", author === name ? "border-info bg-info/10" : "border-border text-muted-foreground hover:text-foreground")}
            >
              {name}
              <span className="text-xs tabular-nums text-muted-foreground">{n}</span>
            </Link>
          ))}
        </nav>
      )}

      {seasons.length > 1 || maps.length > 1 ? (
        // Rarer filters stay folded so the page keeps its height; open when one is in use.
        <details open={!!season || !!map} className="group">
          <summary className="inline-flex min-h-8 cursor-pointer items-center text-sm text-muted-foreground hover:text-foreground">{tr("moreFilters")}</summary>
          <div className="mt-2 space-y-2">
            {seasons.length > 1 ? (
              <nav aria-label={tr("season")} className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-sm text-muted-foreground">{tr("season")}</span>
                {seasons.map((x) => (
                  <Link key={x} href={href({ ...cur, season: season === x ? undefined : x })} rel="nofollow" aria-current={season === x ? "page" : undefined} className={cn("inline-flex h-8 items-center rounded-lg border px-3 text-sm transition-colors", season === x ? "border-info bg-info/10" : "border-border text-muted-foreground hover:text-foreground")}>
                    {seasonNo(x) || x}
                  </Link>
                ))}
              </nav>
            ) : null}
            {maps.length > 1 ? (
              <nav aria-label={tr("map")} className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-sm text-muted-foreground">{tr("map")}</span>
                {maps.map((x) => (
                  <Link key={x} href={href({ ...cur, map: map === x ? undefined : x })} rel="nofollow" aria-current={map === x ? "page" : undefined} className={cn("inline-flex h-8 items-center rounded-lg border px-3 text-sm transition-colors", map === x ? "border-info bg-info/10" : "border-border text-muted-foreground hover:text-foreground")}>
                    {mapLabel(x, lang)}
                  </Link>
                ))}
              </nav>
            ) : null}
          </div>
        </details>
      ) : null}

      <nav aria-label={tr("sort")} className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-sm text-muted-foreground">{tr("sort")}</span>
        {SORTS.map((x) => (
          <Link
            key={x}
            href={href({ ...cur, sort: x })}
            rel="nofollow"
            aria-current={sort === x ? "page" : undefined}
            className={cn("inline-flex h-8 items-center rounded-lg border px-3 text-sm transition-colors", sort === x ? "border-info bg-info/10" : "border-border text-muted-foreground hover:text-foreground")}
          >
            {tr(`sorts.${x}`)}
          </Link>
        ))}
      </nav>

      {builds.length === 0 ? (
        <p className="text-muted-foreground">
          {tr("noBuild")}{" "}{styles.length ? pick(lang, "de ce style ", "in this style ") : ""}{tr("for")}{" "}{civCodeLabel(civ, lang)} {tr("yet")}</p>
      ) : (
        <Card className="shadow-stack mr-2.5 mb-2.5">
          <CardContent className="divide-y divide-border">
            {visible.map((b) => (
              <BuildRow key={b.id} b={b} />
            ))}
            {rest.length > 0 && (
              <details className="group">
                <summary className="cursor-pointer list-none py-3 text-sm font-medium text-brand-text hover:underline group-open:hidden [&::-webkit-details-marker]:hidden">
                  {tr("seeThe")}{" "}{rest.length} {tr("others")}</summary>
                <div className="divide-y divide-border">
                  {rest.map((b) => (
                    <BuildRow key={b.id} b={b} />
                  ))}
                </div>
              </details>
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}

export default function BuildsPage({ searchParams }: PageProps<"/[locale]/aoe4/builds">) {
  const t = useTranslations("Aoe4BuildsPage");
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <h1>{t("builds")}</h1>
        <p className="max-w-prose text-muted-foreground">
          {t("communityBuildOrdersByCivilization")}</p>
        <SourceCredit />
        <p>
          <Link href="/aoe4/builds/editeur" className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm font-semibold hover:border-info">{t("writeMine")}</Link>
        </p>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loadingBuilds")}</p>}>
        <Builds searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
