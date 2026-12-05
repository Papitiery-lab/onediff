import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { getChampions, getItems, getRunes } from "@/games/lol/data/ddragon";
import { PatchNote } from "@/games/lol/components/patch-note";
import { PlayerSearch } from "@/games/lol/components/player-search";

export const metadata = { title: "League of Legends" };

async function Sections() {
  const [champions, items, runes] = await Promise.all([getChampions(), getItems(), getRunes()]);
  const links = [
    { href: "/lol/champions", label: "Champions", n: champions.length },
    { href: "/lol/objets", label: "Objets", n: items.length },
    { href: "/lol/runes", label: "Runes", n: runes.reduce((s, p) => s + p.keystones.length + p.rows.flat().length, 0) },
  ];
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {links.map((l) => (
        <li key={l.href}>
          <Link
            href={l.href}
            className="flex items-baseline justify-between gap-2 rounded-xl border border-border bg-card p-4 font-medium transition-colors hover:border-brand/60"
          >
            {l.label}
            <span className="score text-sm text-muted-foreground">{l.n}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function LolHome() {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">League of Legends</h1>
        <Suspense fallback={null}>
          <PatchNote />
        </Suspense>
      </header>
      <PlayerSearch />
      <Suspense fallback={null}>
        <Sections />
      </Suspense>
    </div>
  );
}
