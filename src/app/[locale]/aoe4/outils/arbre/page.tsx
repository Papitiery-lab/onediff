import { Suspense } from "react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { getTechTree } from "@/games/aoe4/tools/tech-tree";
import { TechTreeView } from "@/games/aoe4/components/tech-tree-view";
import { CivPicker } from "@/games/aoe4/components/civ-picker";

export const metadata = { title: "Arbre des technologies AoE IV" };

type Search = { civ?: string };
const CIVS = Object.keys(DATA_CIVS).sort((a, b) => civLabel(DATA_CIVS[a]).localeCompare(civLabel(DATA_CIVS[b]), "fr"));

async function Tree({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const civ = sp.civ && sp.civ in DATA_CIVS ? sp.civ : "en";
  const tree = await getTechTree(civ);
  return (
    <>
      <CivPicker
        label="Civilisation"
        choices={CIVS.map((c) => ({ key: c, slug: DATA_CIVS[c], label: civLabel(DATA_CIVS[c]), href: `/aoe4/outils/arbre?civ=${c}`, active: c === civ }))}
      />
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
