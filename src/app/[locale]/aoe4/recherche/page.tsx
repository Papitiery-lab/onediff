import { Link } from "@/i18n/navigation";
import { localRedirect } from "@/i18n/local-redirect";
import { Suspense } from "react";
import { searchPlayers } from "@/games/aoe4/aoe4world/client";
import { forgivingPlayerSearch } from "@/games/aoe4/aoe4world/forgiving-search";
import { EmptyState } from "@/components/common/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { SearchForm } from "../../search-form";
import { AddToMyAccounts } from "@/games/aoe4/components/my-accounts";
import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Aoe4Search");
  return { title: t("title") };
}

async function Results({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim() ?? "";
  const t = await getTranslations("Aoe4Search");
  if (/^\d+$/.test(q)) await localRedirect(`/aoe4/joueurs/${q}`);
  if (q.length < 3) return <p className="text-muted-foreground">{t("min")}</p>;

  const players = await forgivingPlayerSearch(q, searchPlayers);
  if (players.length === 1) await localRedirect(`/aoe4/joueurs/${players[0].profile_id}`);
  if (players.length === 0) return <EmptyState>{t("none", { q })}</EmptyState>;

  return (
    <Card>
      <CardContent className="divide-y divide-border">
        {players.map((p) => (
          <div key={p.profile_id} className="flex items-center gap-2 py-1.5">
            <Link
              href={`/aoe4/joueurs/${p.profile_id}`}
              className="flex min-w-0 flex-1 items-center justify-between gap-3 py-1 transition-colors hover:text-brand-text"
            >
              <span className="truncate">{p.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {p.country?.toUpperCase()} · #{p.profile_id}
              </span>
            </Link>
            <AddToMyAccounts id={p.profile_id} compact />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default async function SearchPage({ searchParams }: PageProps<"/[locale]/aoe4/recherche">) {
  const t = await getTranslations("Aoe4Search");
  return (
    <section className="space-y-6">
      <h1>{t("title")}</h1>
      <SearchForm />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Results searchParams={searchParams as Promise<{ q?: string }>} />
      </Suspense>
    </section>
  );
}
