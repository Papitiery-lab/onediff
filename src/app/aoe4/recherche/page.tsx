import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { searchPlayers } from "@/lib/aoe4world/client";
import { SearchForm } from "../../search-form";

export const metadata = { title: "Recherche" };

async function Results({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim() ?? "";
  if (/^\d+$/.test(q)) redirect(`/aoe4/joueurs/${q}`);
  if (q.length < 3) return <p className="text-zinc-400">Tape au moins 3 caractères.</p>;

  const { players } = await searchPlayers(q);
  if (players.length === 1) redirect(`/aoe4/joueurs/${players[0].profile_id}`);
  if (players.length === 0) return <p className="text-zinc-400">Aucun joueur trouvé pour « {q} ».</p>;

  return (
    <ul className="divide-y divide-zinc-800">
      {players.map((p) => (
        <li key={p.profile_id} className="py-2">
          <Link href={`/aoe4/joueurs/${p.profile_id}`} className="hover:underline">
            {p.name}
          </Link>
          <span className="ml-2 text-xs text-zinc-500">
            {p.country?.toUpperCase()} · #{p.profile_id}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/aoe4/recherche">) {
  return (
    <section className="space-y-6">
      <SearchForm />
      <Suspense fallback={<p className="text-zinc-400">Recherche…</p>}>
        <Results searchParams={searchParams as Promise<{ q?: string }>} />
      </Suspense>
    </section>
  );
}
