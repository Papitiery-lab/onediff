import { Link } from "@/i18n/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SearchForm } from "./search-form";

const AOE4_LINKS = [
  { href: "/aoe4/recherche", label: "Analyse de partie" },
  { href: "/aoe4/progression", label: "Ma progression" },
  { href: "/aoe4/civilisations", label: "Civilisations" },
  { href: "/aoe4/builds", label: "Builds" },
];

const LOL_LINKS = [
  { href: "/lol/champions", label: "Champions" },
  { href: "/lol/objets", label: "Objets" },
  { href: "/lol/runes", label: "Runes" },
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
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/compte" className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-5 font-medium text-on-brand btn-press">
            Commencer à progresser <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="max-w-xl pt-2">
          <SearchForm />
        </div>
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
                    </span>
                    <ArrowRight className="mt-1 size-4 shrink-0 transition-transform group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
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
        </div>
      </section>
    </div>
  );
}
