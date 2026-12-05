import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { getTechTree } from "@/games/aoe4/tools/tech-tree";
import { TechTreeView } from "@/games/aoe4/components/tech-tree-view";
import { cn } from "@/lib/utils";

export const metadata = { title: "Arbre des technologies AoE IV" };

type Search = { civ?: string };
const CIVS = Object.keys(DATA_CIVS).sort((a, b) => civLabel(DATA_CIVS[a]).localeCompare(civLabel(DATA_CIVS[b]), "fr"));

async function Tree({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const civ = sp.civ && sp.civ in DATA_CIVS ? sp.civ : "en";
  const tree = await getTechTree(civ);
  return (
    <>
      <nav aria-label="Civilisation" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:flex-wrap">
        {CIVS.map((c) => (
          <Link
            key={c}
            href={`/aoe4/outils/arbre?civ=${c}`}
            aria-current={c === civ ? "page" : undefined}
            scroll={false}
            className={cn(
              "shrink-0 rounded-md border px-3 py-1.5 text-sm whitespace-nowrap transition-colors",
              c === civ ? "border-info bg-info/15 text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {civLabel(DATA_CIVS[c])}
          </Link>
        ))}
      </nav>
      <TechTreeView key={civ} tree={tree} />
    </>
  );
}

export default function TechTreePage({ searchParams }: PageProps<"/[locale]/aoe4/outils/arbre">) {
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">Arbre des technologies</h1>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">Chargement de l&apos;arbre…</p>}>
        <Tree searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
