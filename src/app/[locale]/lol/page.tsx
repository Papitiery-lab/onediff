import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { getChampions, getItems, getRunes } from "@/games/lol/data/ddragon";
import { PatchNote } from "@/games/lol/components/patch-note";

export const metadata = { title: "League of Legends" };

/** Champions Martin joue en jungle : raccourcis de la page d'accueil du jeu. */
const MAINS = ["Naafiri", "Skarner"];

async function Counts() {
  const [champions, items, runes] = await Promise.all([getChampions(), getItems(), getRunes()]);
  const mains = champions.filter((c) => MAINS.includes(c.id));
  const links = [
    { href: "/lol/champions", label: "Champions", n: champions.length, text: "Sorts, statistiques et conseils de chaque champion." },
    { href: "/lol/objets", label: "Objets", n: items.length, text: "Les objets de la Faille de l'invocateur, leur prix et leur recette." },
    { href: "/lol/runes", label: "Runes", n: runes.reduce((s, p) => s + p.keystones.length + p.rows.flat().length, 0), text: "Les cinq voies, leurs runes clés et leurs lignes." },
  ];
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-3">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="group block h-full border border-border bg-card p-4 transition-colors hover:border-brand/60">
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{l.label}</span>
                <span className="score text-sm text-muted-foreground">{l.n}</span>
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">{l.text}</span>
            </Link>
          </li>
        ))}
      </ul>
      {mains.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span>Exemples :</span>
          {mains.map((c) => (
            <Link key={c.id} href={`/lol/champions/${c.id}`} className="inline-flex items-center gap-1 hover:text-brand-text">
              {c.name} <ArrowRight className="size-3.5" />
            </Link>
          ))}
        </p>
      )}
    </>
  );
}

export default function LolHome() {
  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">League of Legends</h1>
        <p className="max-w-2xl text-muted-foreground">
          L&apos;encyclopédie du jeu est ouverte : champions, objets et runes, à jour à chaque patch. L&apos;historique des
          parties et l&apos;analyse arrivent dès que Riot nous donne l&apos;accès à son API.
        </p>
        <Suspense fallback={null}>
          <PatchNote />
        </Suspense>
      </header>
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <Counts />
      </Suspense>
      <section className="space-y-2">
        <h2>Historique des parties</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Cherche un joueur par son Riot ID (Pseudo#TAG) pour voir ses dernières parties, ses champions et son rang. Cette
          page attend la clé de production de Riot.{" "}
          <Link href="/lol/joueurs" className="text-brand-text hover:underline">
            En savoir plus
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
