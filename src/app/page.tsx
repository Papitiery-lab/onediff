import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SearchForm } from "./search-form";

/** Example profiles shown on the home page: Martin and his usual teammates. */
const EXAMPLES = [
  { id: 8916202, name: "Papitiery" },
  { id: 8708795, name: "Algea" },
  { id: 8708332, name: "Drumz" },
];

const AOE4_LINKS = [
  { href: "/aoe4/recherche", label: "Analyse de partie", text: "Âges, villageois, ressources, combats et compositions, joueur par joueur." },
  { href: "/aoe4/progression", label: "Ma progression", text: "Ton niveau sur 10 parties, trois objectifs par semaine, tes séries." },
  { href: "/aoe4/civilisations", label: "Civilisations", text: "Taux de victoire par civilisation et par niveau." },
  { href: "/aoe4/builds", label: "Builds", text: "Les build orders d'aoe4guides, étape par étape." },
];

const SOON = ["League of Legends", "Teamfight Tactics", "World of Warcraft", "Counter-Strike 2", "Valorant"];

export default function Home() {
  return (
    <div className="space-y-14">
      <section className="relative space-y-5 pt-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/1diff-autocollant.svg"
          alt=""
          width={269}
          height={157}
          className="pointer-events-none absolute top-4 right-0 hidden w-56 rotate-6 lg:block"
        />
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-6xl">
          Tu as perdu ? On te dit pourquoi.
        </h1>
        <p className="max-w-xl text-muted-foreground">
          Tape ton pseudo aoe4world. On reprend tes dernières parties et on regarde ce qui a coincé.
        </p>
        <div className="max-w-xl">
          <SearchForm />
        </div>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span>Exemples :</span>
          {EXAMPLES.map((e) => (
            <Link key={e.id} href={`/aoe4/joueurs/${e.id}`} className="inline-flex items-center gap-1 hover:text-brand-text">
              {e.name} <ArrowRight className="size-3.5" />
            </Link>
          ))}
        </p>
      </section>

      <section className="grid gap-8 lg:grid-cols-3 lg:items-start">
        <div className="featured rounded-lg p-5 sm:p-6 lg:col-span-2">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-bold">Age of Empires IV</h2>
            <Link href="/aoe4" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium hover:text-brand-text">
              Tout voir <ArrowUpRight className="size-4" />
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-border border-t border-border">
            {AOE4_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="group flex items-start justify-between gap-4 py-3 hover:text-brand-text">
                  <span>
                    <span className="font-medium">{l.label}</span>
                    <span className="block text-sm text-muted-foreground">{l.text}</span>
                  </span>
                  <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-brand-text" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="font-pixel text-sm text-muted-foreground">Bientôt</h2>
          <ul className="divide-y divide-border border-y border-border text-sm">
            {SOON.map((g) => (
              <li key={g} className="py-2.5">
                {g}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            Puis les patch notes résumés en français, les tier lists et le calendrier e-sport.
          </p>
        </div>
      </section>
    </div>
  );
}
