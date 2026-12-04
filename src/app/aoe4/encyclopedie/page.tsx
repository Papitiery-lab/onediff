import Link from "next/link";
import { Suspense } from "react";
import { frenchName, getIndex, isKind, KINDS, type Kind } from "@/games/aoe4/data/catalog";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { FilterLinks, withParams } from "@/components/common/filter-links";

export const metadata = { title: "Encyclopédie Age of Empires IV" };

type Search = { type?: string; civ?: string; q?: string };
const PATH = "/aoe4/encyclopedie";

async function Catalog({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const kind: Kind = isKind(sp.type) ? sp.type : "unites";
  const civ = sp.civ && sp.civ in DATA_CIVS ? sp.civ : undefined;
  const q = sp.q?.trim().toLowerCase() || undefined;
  const base = { type: kind === "unites" ? undefined : kind, civ, q: sp.q?.trim() || undefined };
  const items = (await getIndex(kind))
    .map((i) => ({ ...i, fr: frenchName(kind, i.id, i.name) }))
    .filter((i) => (!civ || i.civs.includes(civ)) && (!q || `${i.fr} ${i.name}`.toLowerCase().includes(q)))
    .sort((a, b) => a.fr.localeCompare(b.fr, "fr"));
  const civs = Object.keys(DATA_CIVS).sort((a, b) => civLabel(DATA_CIVS[a]).localeCompare(civLabel(DATA_CIVS[b]), "fr"));

  return (
    <>
      <FilterLinks
        label="Catégorie"
        current={kind}
        items={(Object.keys(KINDS) as Kind[]).map((k) => ({
          value: k,
          label: KINDS[k].label,
          href: withParams(PATH, base, { type: k === "unites" ? undefined : k }),
        }))}
      />
      <form action={PATH} className="flex flex-wrap items-center gap-2" role="search">
        {base.type && <input type="hidden" name="type" value={base.type} />}
        <input
          name="q"
          defaultValue={base.q}
          aria-label="Chercher par nom"
          placeholder="Chercher par nom (en anglais pour l'instant)"
          className="h-10 min-w-0 flex-1 rounded-md border border-border bg-card px-3 text-base sm:max-w-xs sm:text-sm"
        />
        <select
          name="civ"
          aria-label="Civilisation"
          defaultValue={civ ?? ""}
          className="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
        >
          <option value="">Toutes les civilisations</option>
          {civs.map((c) => (
            <option key={c} value={c}>
              {civLabel(DATA_CIVS[c])}
            </option>
          ))}
        </select>
        <button className="h-10 rounded-md border border-border px-4 text-sm hover:bg-muted">Filtrer</button>
      </form>
      <p className="text-sm text-muted-foreground">
        {items.length} {KINDS[kind].label.toLowerCase()}
        {civ ? ` pour ${civLabel(DATA_CIVS[civ])}` : ""}.
      </p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <li key={i.id}>
            <Link
              href={`${PATH}/${kind}/${i.id}${civ ? `?civ=${civ}` : ""}`}
              className="flex items-center gap-3 rounded-lg border border-border bg-card p-2.5 transition-colors hover:border-amber-500/50"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.icon} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0 rounded" />
              <span className="min-w-0">
                <span className="block truncate font-medium">{i.fr}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {[i.category, i.unique ? "unique" : null].filter(Boolean).join(" · ")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function EncyclopediaPage({ searchParams }: PageProps<"/aoe4/encyclopedie">) {
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">Encyclopédie</h1>
        <p className="text-sm text-muted-foreground">
          Unités, bâtiments et technologies, avec leurs statistiques tirées des fichiers du jeu par{" "}
          <a href="https://data.aoe4world.com" className="text-amber-400 hover:underline">
            data.aoe4world.com
          </a>
          .
        </p>
      </header>
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <Catalog searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
