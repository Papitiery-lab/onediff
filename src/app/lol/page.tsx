import Link from "next/link";
import { Suspense } from "react";
import { getChampions, getItems, getRunes } from "@/games/lol/data/ddragon";
import { PatchNote } from "@/games/lol/components/patch-note";

export const metadata = { title: "League of Legends" };

async function Counts() {
  const [champions, items, runes] = await Promise.all([getChampions(), getItems(), getRunes()]);
  const links = [
    { href: "/lol/champions", label: "Champions", n: champions.length },
    { href: "/lol/objets", label: "Objets", n: items.length },
    { href: "/lol/runes", label: "Runes", n: runes.reduce((s, p) => s + p.keystones.length + p.rows.flat().length, 0) },
  ];
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-3">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="group block h-full rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/60">
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{l.label}</span>
                <span className="score text-sm text-muted-foreground">{l.n}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function LolHome() {
  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">League of Legends</h1>
        <Suspense fallback={null}>
          <PatchNote />
        </Suspense>
      </header>
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <Counts />
      </Suspense>
      <section className="space-y-2">
        <h2>Historique des parties</h2>
        <Link href="/lol/joueurs" className="text-sm text-brand-text hover:underline">
          Chercher un joueur
        </Link>
      </section>
    </div>
  );
}
