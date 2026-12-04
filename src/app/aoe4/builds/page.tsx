import Link from "next/link";
import { Suspense } from "react";
import { Eye } from "lucide-react";
import { listBuilds, ORDER_BY, type OrderBy } from "@/games/aoe4/aoe4guides/client";
import { CIVS, civCodeLabel, isCivCode, mapLabel, strategyLabel, type CivCode } from "@/games/aoe4/aoe4guides/civs";
import { formatSeconds } from "@/games/aoe4/aoe4guides/rich-text";
import { SourceCredit } from "@/games/aoe4/components/rich-text";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata = { title: "Builds Age of Empires IV" };

const SORTS: Record<OrderBy, string> = { score: "Populaires", timeCreated: "Récents", views: "Plus vus" };

type Search = { civ?: string; tri?: string };

function href(civ: CivCode | undefined, tri: OrderBy) {
  const q = new URLSearchParams();
  if (civ) q.set("civ", civ);
  if (tri !== "score") q.set("tri", tri);
  const s = q.toString();
  return s ? `/aoe4/builds?${s}` : "/aoe4/builds";
}

const chip = (active: boolean) =>
  cn(
    "shrink-0 rounded-md border px-3 py-2 text-sm transition-colors",
    active ? "border-amber-500/60 bg-amber-500/10 text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
  );

async function Builds({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const civ = isCivCode(sp.civ) ? sp.civ : undefined;
  const tri: OrderBy = (ORDER_BY as readonly string[]).includes(sp.tri ?? "") ? (sp.tri as OrderBy) : "score";
  const builds = await listBuilds(civ, tri);
  const civs = (Object.keys(CIVS) as CivCode[]).sort((a, b) => CIVS[a].label.localeCompare(CIVS[b].label, "fr"));

  return (
    <>
      <nav aria-label="Civilisation" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:flex-wrap">
        <Link href={href(undefined, tri)} className={chip(!civ)} aria-current={!civ ? "page" : undefined}>
          Toutes
        </Link>
        {civs.map((c) => (
          <Link key={c} href={href(c, tri)} className={chip(civ === c)} aria-current={civ === c ? "page" : undefined}>
            {CIVS[c].label}
          </Link>
        ))}
      </nav>
      <nav aria-label="Tri" className="flex gap-1">
        {ORDER_BY.map((o) => (
          <Link key={o} href={href(civ, o)} className={chip(tri === o)} aria-current={tri === o ? "page" : undefined}>
            {SORTS[o]}
          </Link>
        ))}
      </nav>

      {builds.length === 0 ? (
        <p className="text-muted-foreground">Aucun build pour {civCodeLabel(civ)} pour l&apos;instant.</p>
      ) : (
        <Card>
          <CardContent className="divide-y divide-border">
            {builds.map((b) => {
              const feudal = b.ageTimings?.feudal;
              const castle = b.ageTimings?.castle;
              return (
                <Link
                  key={b.id}
                  href={`/aoe4/builds/${b.id}`}
                  className="grid gap-1 py-3 transition-colors hover:text-amber-400 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{b.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {[civCodeLabel(b.civ), strategyLabel(b.strategy), mapLabel(b.map), b.author && `par ${b.author}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <span className="flex gap-4 text-xs text-muted-foreground tabular-nums">
                    {feudal && <span>Féodal {formatSeconds(feudal.t)}</span>}
                    {castle && <span>Château {formatSeconds(castle.t)}</span>}
                    <span className="inline-flex items-center gap-1">
                      <Eye className="size-3.5" aria-hidden />
                      {b.views.toLocaleString("fr-FR")}
                      <span className="sr-only">vues</span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      )}
    </>
  );
}

export default function BuildsPage({ searchParams }: PageProps<"/aoe4/builds">) {
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">Builds</h1>
        <SourceCredit />
      </header>
      <Suspense fallback={<p className="text-muted-foreground">Chargement des builds…</p>}>
        <Builds searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
