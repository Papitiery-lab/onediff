import { Link } from "@/i18n/navigation";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCatalog, getTechnologies, UNIT_ROLES } from "@/games/aoe4/data/encyclopedia";
import { isKind } from "@/games/aoe4/data/catalog";
import { orderedCivs } from "@/games/aoe4/data/civ-guide";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { EncyclopediaSearch } from "@/games/aoe4/components/encyclopedia-search";

export const metadata = { title: "Encyclopédie Age of Empires IV" };

const PATH = "/aoe4/encyclopedie";

const TOOLS: { label: string; text: string; href?: string }[] = [
  { label: "Tier list des civs", text: "Taux de victoire par mode, Elo et carte.", href: "/aoe4/civilisations" },
  { label: "Builds", text: "Les build orders d'aoe4guides par civ et par stratégie.", href: "/aoe4/builds" },
  { label: "Matchups", text: "Le taux de victoire de chaque civ contre chaque autre.", href: "/aoe4/outils/matchups" },
  { label: "Simulateur de combat", text: "Armée contre armée, avec les vraies stats.", href: "/aoe4/outils/simulateur" },
  { label: "Calculateur de production", text: "Combien de villageois pour produire en continu.", href: "/aoe4/outils/production" },
  { label: "Comparer", text: "Deux unités ou deux civs côte à côte." },
  { label: "Cartes", text: "Chaque carte, ses ressources et ses particularités.", href: "/aoe4/outils/cartes" },
];

async function Overview() {
  const [units, buildings, techs] = await Promise.all([getCatalog("unites"), getCatalog("batiments"), getTechnologies()]);
  const tiles = [
    { kind: "unites", label: "Unités", n: units.length, text: "Chaque unité, toutes civilisations : coût, stats par âge, améliorations, qui elle bat." },
    { kind: "batiments", label: "Bâtiments", n: buildings.length, text: "Ce que chaque bâtiment produit, les monuments de chaque âge et les civs qui les ont." },
    { kind: "technologies", label: "Technologies", n: techs.items.length, text: "L'effet de chaque technologie, son coût, son âge et le bâtiment où la rechercher." },
  ];
  const roles = UNIT_ROLES.map((r) => ({ ...r, n: units.filter((u) => u.group === r.id).length })).filter((r) => r.n > 0);

  return (
    <>
      <div className="grid gap-4 md:grid-cols-[1.3fr_1fr_1fr]">
        {tiles.map((t, i) => (
          <Link
            key={t.kind}
            href={`${PATH}/${t.kind}`}
            className={
              i === 0
                ? "featured-gold group flex flex-col justify-between gap-6 p-5"
                : "group flex flex-col justify-between gap-6 rounded-xl border border-border bg-card p-5 hover:border-brand/60"
            }
          >
            <span className="score text-4xl tabular-nums">{t.n}</span>
            <span>
              <span className="block text-lg font-semibold group-hover:underline">{t.label}</span>
              <span className={i === 0 ? "block text-sm opacity-80" : "block text-sm text-muted-foreground"}>{t.text}</span>
            </span>
          </Link>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg">Unités par rôle</h2>
        <ul className="grid grid-cols-2 border-t border-l border-border sm:grid-cols-3 lg:grid-cols-5">
          {roles.map((r) => (
            <li key={r.id} className="border-r border-b border-border">
              <Link href={`${PATH}/unites#${r.id}`} className="flex items-baseline justify-between gap-2 px-3 py-3 text-sm hover:bg-muted">
                <span>{r.label}</span>
                <span className="score text-muted-foreground tabular-nums">{r.n}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Civs() {
  return (
    <section id="civilisations" className="scroll-mt-24 space-y-3">
      <h2 className="text-lg">Civilisations</h2>
      <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
        {orderedCivs().map(({ slug, guide }) => (
          <li key={slug} className="border-b border-border">
            <Link
              href={`${PATH}/civilisations/${slug}`}
              className={guide.variantOf ? "group block border-l-2 border-brand/50 py-2.5 pl-3" : "group block py-2.5"}
            >
              <span className="flex items-baseline gap-2">
                <span className="font-medium group-hover:text-brand-text">{civLabel(slug)}</span>
                {guide.variantOf && <span className="text-[11px] text-muted-foreground">variante</span>}
              </span>
              <span className="block truncate text-xs text-muted-foreground">{guide.keywords.join(" · ")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tools() {
  return (
    <section className="space-y-3">
      <h2 className="text-lg">Outils</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((t) => (
          <li key={t.label}>
            {t.href ? (
              <Link href={t.href} className="block h-full rounded-xl border border-border bg-card p-3 hover:border-brand/60">
                <span className="block font-medium">{t.label}</span>
                <span className="block text-sm text-muted-foreground">{t.text}</span>
              </Link>
            ) : (
              <div className="rounded-xl h-full border border-dashed border-border p-3 text-muted-foreground">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{t.label}</span>
                  <span className="font-pixel text-[10px] uppercase">Bientôt</span>
                </span>
                <span className="block text-sm">{t.text}</span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

async function LegacyRedirect({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  // Old links: /aoe4/encyclopedie?type=batiments&civ=fr&q=…
  const sp = await searchParams;
  if (isKind(sp.type) || sp.civ || sp.q) {
    const q = new URLSearchParams();
    if (sp.civ) q.set("civ", sp.civ);
    if (sp.q) q.set("q", sp.q);
    const s = q.toString();
    redirect(`${PATH}/${isKind(sp.type) ? sp.type : "unites"}${s ? `?${s}` : ""}`);
  }
  return null;
}

export default function EncyclopediaPage({ searchParams }: PageProps<"/[locale]/aoe4/encyclopedie">) {
  return (
    <section className="space-y-8">
      <Suspense>
        <LegacyRedirect searchParams={searchParams as Promise<Record<string, string | undefined>>} />
      </Suspense>
      <header className="space-y-3">
        <h1>Encyclopédie</h1>
        <p className="max-w-2xl text-muted-foreground">
          Tout Age of Empires IV en français, avec les noms officiels du jeu et des chiffres à jour du dernier patch.
        </p>
        <EncyclopediaSearch />
      </header>
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <Overview />
      </Suspense>
      <Civs />
      <Tools />
      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        Chiffres :{" "}
        <a href="https://data.aoe4world.com" className="text-brand-text hover:underline">
          data.aoe4world.com
        </a>{" "}
        (extraits des fichiers du jeu, licence MIT), noms et descriptions officiels du jeu en français. Mots-clés des civs : 1DIFF.
      </p>
    </section>
  );
}
