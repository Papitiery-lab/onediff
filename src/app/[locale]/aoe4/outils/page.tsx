import { Link } from "@/i18n/navigation";
import { ArrowRight } from "lucide-react";

export const metadata = { title: "Outils Age of Empires IV" };

const TOOLS = [
  {
    href: "/aoe4/outils/arbre",
    title: "Arbre des technologies",
    text: "Tout ce que chaque civilisation produit et recherche, bâtiment par bâtiment et âge par âge.",
  },
  {
    href: "/aoe4/outils/matchups",
    title: "Matchups",
    text: "Le taux de victoire de chaque civilisation contre chaque autre, en 1v1, par tranche d'Elo. Choisis ta civ pour voir ses meilleurs et ses pires adversaires.",
  },
  {
    href: "/aoe4/outils/simulateur",
    title: "Simulateur de combat",
    text: "Mets deux armées face à face, avec l'âge et la forge de chacune. Le simulateur dit qui gagne, en combien de temps et ce que chaque camp perd.",
  },
  {
    href: "/aoe4/outils/production",
    title: "Calculateur de production",
    text: "Combien coûte une production continue, minute par minute, et combien de villageois il faut sur chaque ressource pour la tenir.",
  },
  {
    href: "/aoe4/outils/cartes",
    title: "Cartes",
    text: "Les cartes du classé, leur durée de partie et la civilisation qui y gagne le plus, avec un lien vers la tier list de chaque carte.",
  },
  {
    href: "/aoe4/outils/meilleures-parties",
    title: "Meilleures parties",
    text: "Les parties récentes du top 50 au plus haut Elo, à analyser en un clic, et les civilisations que jouent les meilleurs joueurs en ce moment.",
  },
];

export default function ToolsPage() {
  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">Outils</h1>
      <ul className="grid gap-4 sm:grid-cols-2">
        {TOOLS.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="group block h-full border border-foreground/20 p-4 transition-colors hover:border-brand">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">{t.title}</h2>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-brand-text" />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{t.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
