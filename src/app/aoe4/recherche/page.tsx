import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { searchPlayers } from "@/games/aoe4/aoe4world/client";
import { Card, CardContent } from "@/components/ui/card";
import { SearchForm } from "../../search-form";

export const metadata = { title: "Recherche" };

async function Results({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim() ?? "";
  if (/^\d+$/.test(q)) redirect(`/aoe4/joueurs/${q}`);
  if (q.length < 3) return <p className="text-muted-foreground">Tape au moins 3 caractères.</p>;

  const { players } = await searchPlayers(q);
  if (players.length === 1) redirect(`/aoe4/joueurs/${players[0].profile_id}`);
  if (players.length === 0) return <p className="text-muted-foreground">Aucun joueur trouvé pour « {q} ».</p>;

  return (
    <Card>
      <CardContent className="divide-y divide-border">
        {players.map((p) => (
          <Link
            key={p.profile_id}
            href={`/aoe4/joueurs/${p.profile_id}`}
            className="flex items-center justify-between py-2.5 transition-colors hover:text-amber-400"
          >
            <span>{p.name}</span>
            <span className="text-xs text-muted-foreground">
              {p.country?.toUpperCase()} · #{p.profile_id}
            </span>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

export default function SearchPage({ searchParams }: PageProps<"/aoe4/recherche">) {
  return (
    <section className="space-y-6">
      <SearchForm />
      <Suspense fallback={<p className="text-muted-foreground">Recherche…</p>}>
        <Results searchParams={searchParams as Promise<{ q?: string }>} />
      </Suspense>
    </section>
  );
}
