import { Link } from "@/i18n/navigation";
import { Autocomplete } from "@/components/common/autocomplete";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isKind, KINDS, type Kind } from "@/games/aoe4/data/catalog";
import { fold, getList } from "@/games/aoe4/data/encyclopedia";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { orderedCivs } from "@/games/aoe4/data/civ-guide";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { CivPicker } from "@/games/aoe4/components/civ-picker";
import { CivMarks } from "@/games/aoe4/components/civ-marks";
import { withParams } from "@/components/common/filter-links";

type Search = { civ?: string; q?: string };
const ROOT = "/aoe4/encyclopedie";

const INTRO: Record<Kind, string> = {
  unites: "Une seule fiche par unité, quelle que soit la civilisation, rangées par rôle.",
  batiments: "Rangés par fonction, avec les monuments de chaque passage d'âge.",
  technologies: "Rangées par bâtiment de recherche. Les technologies propres à une civ sont à part.",
};

export function generateStaticParams() {
  return Object.keys(KINDS).map((kind) => ({ kind }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/encyclopedie/[kind]">) {
  const { kind } = await params;
  return { title: isKind(kind) ? `${KINDS[kind].label} · Encyclopédie AoE IV` : "Encyclopédie AoE IV" };
}

async function List({ kind, searchParams }: { kind: Kind; searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const civ = sp.civ && sp.civ in DATA_CIVS ? sp.civ : undefined;
  const q = sp.q?.trim() || undefined;
  const fq = q ? fold(q) : undefined;
  const path = `${ROOT}/${kind}`;
  const { items, groups } = await getList(kind);
  const shown = items.filter((i) => (!civ || i.civs.includes(civ)) && (!fq || fold(`${i.fr} ${i.en}`).includes(fq)));

  return (
    <>
      <CivPicker
        label="Civilisation"
        all={{ label: "Toutes", href: withParams(path, { q }, { civ: undefined }), active: !civ }}
        choices={orderedCivs().map(({ guide, slug }) => ({
          key: slug,
          slug,
          label: civLabel(slug),
          href: withParams(path, { q }, { civ: guide.code }),
          active: civ === guide.code,
        }))}
      />
      <form action={path} className="flex flex-wrap items-center gap-2" role="search">
        {civ && <input type="hidden" name="civ" value={civ} />}
        <Autocomplete
          source={kind}
          defaultValue={q}
          label="Filtrer par nom"
          placeholder="Filtrer par nom, en français ou en anglais"
          className="min-w-0 flex-1 sm:max-w-xs"
          inputClassName="h-10 rounded-xl border border-border bg-card px-3 text-base sm:text-sm"
        />
        <button className="rounded-lg h-10 border border-border px-4 text-sm hover:bg-muted">Filtrer</button>
        <span className="text-sm text-muted-foreground">
          {shown.length} {KINDS[kind].label.toLowerCase()}
          {civ ? ` pour ${civLabel(DATA_CIVS[civ])}` : ""}
        </span>
      </form>

      {groups.length > 3 && (
        <nav aria-label="Groupes" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {groups.map((g) => {
            const n = shown.filter((i) => i.group === g.id).length;
            return n ? (
              <a key={g.id} href={`#${g.id}`} className="text-muted-foreground hover:text-foreground">
                {g.label} <span className="tabular-nums">{n}</span>
              </a>
            ) : null;
          })}
        </nav>
      )}

      {groups.map((g) => {
        // Shared elements first (most civilizations), then the unique ones.
        const list = shown
          .filter((i) => i.group === g.id)
          .sort((a, b) => Number(a.civs.length < 4) - Number(b.civs.length < 4) || a.fr.localeCompare(b.fr, "fr"));
        if (!list.length) return null;
        return (
          <section key={g.id} id={g.id} className="scroll-mt-24 space-y-3">
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 className="text-lg">{g.label}</h2>
              <span className="score text-muted-foreground tabular-nums">{list.length}</span>
              {g.hint && <span className="text-sm text-muted-foreground">{g.hint}</span>}
            </div>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((i) => (
                <li key={i.id}>
                  <Link
                    href={`${path}/${i.id}${civ ? `?civ=${civ}` : ""}`}
                    className="flex h-full items-center gap-3 rounded-xl border border-border bg-card p-2.5 hover:border-brand/60"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={i.icon} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0" />
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="block truncate font-medium">{i.fr}</span>
                      <CivMarks civs={i.civs} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {!shown.length && <p className="text-muted-foreground">Rien ne correspond à ce filtre.</p>}
    </>
  );
}

export default async function KindPage({ params, searchParams }: PageProps<"/[locale]/aoe4/encyclopedie/[kind]">) {
  const { kind } = await params;
  if (!isKind(kind)) notFound();
  return (
    <section className="space-y-5">
      <header className="space-y-2">
        <Link href={ROOT} className="text-sm text-muted-foreground hover:text-foreground">
          ← Encyclopédie
        </Link>
        <h1>{KINDS[kind].label}</h1>
        <p className="text-muted-foreground">{INTRO[kind]}</p>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">Chargement…</p>}>
        <List kind={kind} searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
