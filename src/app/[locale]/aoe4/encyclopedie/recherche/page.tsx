import { Link } from "@/i18n/navigation";
import { localRedirect } from "@/i18n/local-redirect";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import type { Lang } from "@/i18n/format";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { CIV_GUIDE, civGuide } from "@/games/aoe4/data/civ-guide";
import { fuzzyRank, matchScore } from "@/lib/fuzzy";
import { fold, getCatalog, getTechnologies, type CatalogItem } from "@/games/aoe4/data/encyclopedia";
import { EncyclopediaSearch } from "@/games/aoe4/components/encyclopedia-search";
import { CivMarks } from "@/games/aoe4/components/civ-marks";

export async function generateMetadata() {
  return { title: (await getTranslations("Aoe4Enc"))("searchMeta") };
}

const ROOT = "/aoe4/encyclopedie";
const LIMIT = 24;

type Hit = { href: string; label: string; icon?: string; civs?: string[]; sub?: string };

/** Exact names first, then names that start with the query, then the rest, then near misses (typos). */
function rank(items: CatalogItem[], q: string): CatalogItem[] {
  return fuzzyRank(q, items, (i) => [i.fr, i.en], (i) => i.fr, Infinity);
}

async function Results({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [t, lang] = await Promise.all([getTranslations("Aoe4Enc"), getLocale() as Promise<Lang>]);
  const raw = (await searchParams).q?.trim() ?? "";
  if (raw.length < 2) return <p className="text-muted-foreground">{t("min2")}</p>;
  const q = fold(raw);
  const [units, buildings, techs] = await Promise.all([getCatalog("unites"), getCatalog("batiments"), getTechnologies()]);

  const civs: Hit[] = Object.keys(CIV_GUIDE).map((slug) => [slug, civGuide(slug, lang)] as const)
    .filter(([slug, g]) => matchScore(q, [civLabel(slug, lang), slug.replace(/_/g, " "), ...g.keywords]) !== null)
    .map(([slug, g]) => ({ href: `${ROOT}/civilisations/${slug}`, label: civLabel(slug, lang), sub: g.keywords.join(", ") }));
  const toHits = (kind: string, list: CatalogItem[]): Hit[] =>
    list.map((i) => ({ href: `${ROOT}/${kind}/${i.id}`, label: lang === "en" ? i.en : i.fr, icon: i.icon, civs: i.civs, sub: i.fr !== i.en ? (lang === "en" ? i.fr : i.en) : undefined }));
  const groups = [
    { label: t("civsTitle"), hits: civs },
    { label: t("kindunites"), hits: toHits("unites", rank(units, q)) },
    { label: t("kindbatiments"), hits: toHits("batiments", rank(buildings, q)) },
    { label: t("kindtechnologies"), hits: toHits("technologies", rank(techs.items, q)) },
  ].filter((g) => g.hits.length);
  const total = groups.reduce((s, g) => s + g.hits.length, 0);
  if (total === 1) await localRedirect(groups[0].hits[0].href);

  return (
    <>
      {total === 0 ? (
        <p className="text-muted-foreground">{t("nothing", { q: raw })}</p>
      ) : (
        groups.map((g) => (
          <section key={g.label} className="space-y-3">
            <div className="flex items-baseline gap-3">
              <h2 className="text-lg">{g.label}</h2>
              <span className="score text-muted-foreground tabular-nums">{g.hits.length}</span>
            </div>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {g.hits.slice(0, LIMIT).map((h) => (
                <li key={h.href}>
                  <Link href={h.href} className="flex h-full items-center gap-3 rounded-xl border border-border bg-card p-2.5 hover:border-brand/60">
                    {h.icon && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={h.icon} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0" />
                    )}
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="block truncate font-medium">{h.label}</span>
                      {h.sub && <span className="block truncate text-xs text-muted-foreground">{h.sub}</span>}
                      {h.civs && <CivMarks civs={h.civs} />}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {g.hits.length > LIMIT && <p className="text-sm text-muted-foreground">{t("andMore", { n: g.hits.length - LIMIT })}</p>}
          </section>
        ))
      )}
      <p className="text-sm text-muted-foreground">
        {t("lookPlayer")}{" "}
        <Link href={`/aoe4/recherche?q=${encodeURIComponent(raw)}`} className="text-brand-text hover:underline">
          {t("searchPlayers", { q: raw })}
        </Link>
        .
      </p>
    </>
  );
}

async function Field({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return <EncyclopediaSearch defaultValue={(await searchParams).q} />;
}

export default async function EncyclopediaSearchPage({ searchParams }: PageProps<"/[locale]/aoe4/encyclopedie/recherche">) {
  const t = await getTranslations("Aoe4Enc");
  const sp = searchParams as Promise<{ q?: string }>;
  return (
    <section className="space-y-6">
      <header className="space-y-3">
        <Link href={ROOT} className="text-sm text-muted-foreground hover:text-foreground">
          {t("back")}
        </Link>
        <h1 className="h1-sm">{t("searchTitle")}</h1>
        <Suspense fallback={<EncyclopediaSearch />}>
          <Field searchParams={sp} />
        </Suspense>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("searching")}</p>}>
        <Results searchParams={sp} />
      </Suspense>
    </section>
  );
}
