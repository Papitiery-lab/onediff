import { Link } from "@/i18n/navigation";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { CIV_GUIDE } from "@/games/aoe4/data/civ-guide";
import { fold, getCatalog, getTechnologies, type CatalogItem } from "@/games/aoe4/data/encyclopedia";
import { EncyclopediaSearch } from "@/games/aoe4/components/encyclopedia-search";
import { CivMarks } from "@/games/aoe4/components/civ-marks";

export const metadata = { title: "Recherche · Encyclopédie AoE IV" };

const ROOT = "/aoe4/encyclopedie";
const LIMIT = 24;

type Hit = { href: string; label: string; icon?: string; civs?: string[]; sub?: string };

/** Exact names first, then names that start with the query, then the rest. */
function rank(items: CatalogItem[], q: string): CatalogItem[] {
  const score = (i: CatalogItem) => {
    const names = [fold(i.fr), fold(i.en)];
    if (names.includes(q)) return 0;
    if (names.some((n) => n.startsWith(q))) return 1;
    if (names.some((n) => n.split(/[\s'-]+/).some((w) => w.startsWith(q)))) return 2;
    return 3;
  };
  return items
    .filter((i) => fold(`${i.fr} ${i.en}`).includes(q))
    .sort((a, b) => score(a) - score(b) || a.fr.localeCompare(b.fr, "fr"));
}

async function Results({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const raw = (await searchParams).q?.trim() ?? "";
  if (raw.length < 2) return <p className="text-muted-foreground">Tape au moins 2 lettres.</p>;
  const q = fold(raw);
  const [units, buildings, techs] = await Promise.all([getCatalog("unites"), getCatalog("batiments"), getTechnologies()]);

  const civs: Hit[] = Object.entries(CIV_GUIDE)
    .filter(([slug, g]) => fold(`${civLabel(slug)} ${slug.replace(/_/g, " ")} ${g.keywords.join(" ")}`).includes(q))
    .map(([slug, g]) => ({ href: `${ROOT}/civilisations/${slug}`, label: civLabel(slug), sub: g.keywords.join(", ") }));
  const toHits = (kind: string, list: CatalogItem[]): Hit[] =>
    list.map((i) => ({ href: `${ROOT}/${kind}/${i.id}`, label: i.fr, icon: i.icon, civs: i.civs, sub: i.fr !== i.en ? i.en : undefined }));
  const groups = [
    { label: "Civilisations", hits: civs },
    { label: "Unités", hits: toHits("unites", rank(units, q)) },
    { label: "Bâtiments", hits: toHits("batiments", rank(buildings, q)) },
    { label: "Technologies", hits: toHits("technologies", rank(techs.items, q)) },
  ].filter((g) => g.hits.length);
  const total = groups.reduce((s, g) => s + g.hits.length, 0);
  if (total === 1) redirect(groups[0].hits[0].href);

  return (
    <>
      {total === 0 ? (
        <p className="text-muted-foreground">Rien dans l&apos;encyclopédie pour « {raw} ».</p>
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
            {g.hits.length > LIMIT && <p className="text-sm text-muted-foreground">Et {g.hits.length - LIMIT} autres : précise ta recherche.</p>}
          </section>
        ))
      )}
      <p className="text-sm text-muted-foreground">
        Tu cherches un joueur ?{" "}
        <Link href={`/aoe4/recherche?q=${encodeURIComponent(raw)}`} className="text-brand-text hover:underline">
          Chercher « {raw} » parmi les joueurs
        </Link>
        .
      </p>
    </>
  );
}

async function Field({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return <EncyclopediaSearch defaultValue={(await searchParams).q} />;
}

export default function EncyclopediaSearchPage({ searchParams }: PageProps<"/[locale]/aoe4/encyclopedie/recherche">) {
  const sp = searchParams as Promise<{ q?: string }>;
  return (
    <section className="space-y-6">
      <header className="space-y-3">
        <Link href={ROOT} className="text-sm text-muted-foreground hover:text-foreground">
          ← Encyclopédie
        </Link>
        <h1 className="h1-sm">Recherche</h1>
        <Suspense fallback={<EncyclopediaSearch />}>
          <Field searchParams={sp} />
        </Suspense>
      </header>
      <Suspense fallback={<p className="text-muted-foreground">Recherche…</p>}>
        <Results searchParams={sp} />
      </Suspense>
    </section>
  );
}
