import { Link } from "@/i18n/navigation";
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

const LOL_LINKS = [
  { href: "/lol/champions", label: "Champions", text: "Sorts, statistiques et conseils, à jour à chaque patch." },
  { href: "/lol/objets", label: "Objets", text: "Prix, recettes et effets des objets de la Faille." },
  { href: "/lol/runes", label: "Runes", text: "Les cinq voies et toutes leurs runes." },
];

const SOON = ["Teamfight Tactics", "World of Warcraft", "Counter-Strike 2", "Valorant"];

export default function Home() {
  return (
    <div className="space-y-14">
      <section className="relative space-y-5 pt-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/1diff-un-jour.svg"
          alt=""
          width={196}
          height={248}
          className="pointer-events-none absolute top-0 right-4 hidden w-[220px] lg:block dark:hidden"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/1diff-un-nuit.svg"
          alt=""
          width={196}
          height={248}
          className="pointer-events-none absolute top-0 right-4 hidden w-[220px] dark:lg:block"
        />
        <h1 className="max-w-3xl text-balance lg:pr-64">Tu veux progresser&nbsp;? On te montre comment.</h1>
        <p className="max-w-xl text-muted-foreground">
          Chaque partie t&apos;apprend quelque chose. 1DIFF analyse tes parties, te montre ce qui marche et te donne un objectif pour la
          suivante. Tous tes comptes au même endroit, sans pub.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/compte" className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-5 font-medium text-on-brand btn-press">
            Commencer à progresser <ArrowRight className="size-4" />
          </Link>
          <span className="text-sm text-muted-foreground">Gratuit. Connexion avec Steam, Discord ou un lien e-mail.</span>
        </div>
        <div className="max-w-xl space-y-2 pt-2">
          <p className="text-sm text-muted-foreground">Ou regarde tout de suite les parties d&apos;un joueur :</p>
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
        <div className="space-y-8 lg:col-span-2">
          <div className="featured-gold p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="no-pixel font-pixel text-2xl">Age of Empires IV</h2>
              <Link href="/aoe4" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
                Tout voir <ArrowUpRight className="size-4" />
              </Link>
            </div>
            <ul className="mt-4 divide-y divide-[#2b160c]/25 border-t border-[#2b160c]/25">
              {AOE4_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="group flex items-start justify-between gap-4 py-3">
                    <span>
                      <span className="font-medium underline-offset-4 group-hover:underline">{l.label}</span>
                      <span className="block text-sm text-[#2b160c]/80">{l.text}</span>
                    </span>
                    <ArrowRight className="mt-1 size-4 shrink-0 transition-transform group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="border border-border bg-card p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="no-pixel font-pixel text-2xl">League of Legends</h2>
              <Link href="/lol" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
                Tout voir <ArrowUpRight className="size-4" />
              </Link>
            </div>
            <ul className="mt-4 divide-y divide-border border-t border-border">
              {LOL_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="group flex items-start justify-between gap-4 py-3">
                    <span>
                      <span className="font-medium underline-offset-4 group-hover:underline">{l.label}</span>
                      <span className="block text-sm text-muted-foreground">{l.text}</span>
                    </span>
                    <ArrowRight className="mt-1 size-4 shrink-0 transition-transform group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted-foreground">L&apos;historique des parties arrive avec la clé de l&apos;API Riot.</p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-pixel text-sm">Bientôt</h2>
          <ul className="divide-y divide-border border-y border-border text-sm">
            {SOON.map((g) => (
              <li key={g} className="py-2.5">
                {g}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            Puis les patch notes résumés en français et les tier lists.
          </p>
        </div>
      </section>
    </div>
  );
}
