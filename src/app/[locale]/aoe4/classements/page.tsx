import { Link } from "@/i18n/navigation";
import { Autocomplete } from "@/components/common/autocomplete";
import { Suspense } from "react";
import { getLeaderboard } from "@/games/aoe4/aoe4world/client";
import { LEADERBOARD_MODES, rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata = { title: "Classements Age of Empires IV" };

type Search = { mode?: string; page?: string; q?: string };
const PATH = "/aoe4/classements";

async function Board({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const mode = LEADERBOARD_MODES.some((m) => m.id === sp.mode) ? sp.mode! : "rm_solo";
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), 200);
  const q = sp.q?.trim() || undefined;
  const base = { mode: mode === "rm_solo" ? undefined : mode, q };
  const lb = await getLeaderboard(mode, { page, query: q && q.length >= 3 ? q : undefined });
  const pages = Math.max(1, Math.ceil(lb.total_count / lb.per_page));

  return (
    <>
      <FilterLinks
        label="Mode"
        current={mode}
        items={LEADERBOARD_MODES.map((m) => ({
          value: m.id,
          label: m.label,
          href: withParams(PATH, { q }, { mode: m.id === "rm_solo" ? undefined : m.id }),
        }))}
      />
      <form action={PATH} className="flex max-w-md gap-2" role="search">
        {base.mode && <input type="hidden" name="mode" value={base.mode} />}
        <Autocomplete
          source="joueurs-aoe4"
          defaultValue={q}
          pick="submit"
          send="label"
          type="text"
          label="Chercher un joueur dans ce classement"
          placeholder="Chercher un joueur dans ce classement"
          className="flex-1"
          inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
        />
        <button className="h-10 rounded-md bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand/90">Chercher</button>
      </form>
      <p className="text-sm text-muted-foreground">
        {LEADERBOARD_MODES.find((m) => m.id === mode)?.label ?? lb.name}
        {lb.season ? ` · saison ${lb.season}` : ""} · {lb.total_count.toLocaleString("fr-FR")} joueurs
      </p>

      {lb.players.length === 0 ? (
        <p className="text-muted-foreground">Aucun joueur trouvé.</p>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-right">#</TableHead>
                  <TableHead>Joueur</TableHead>
                  <TableHead className="hidden sm:table-cell">Rang</TableHead>
                  <TableHead className="text-right">Elo</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Parties</TableHead>
                  <TableHead className="text-right">Victoires</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lb.players.map((p) => (
                  <TableRow key={p.profile_id}>
                    <TableCell className="text-right tabular-nums text-muted-foreground">{p.rank}</TableCell>
                    <TableCell className="max-w-[14rem] truncate">
                      <Link href={`/aoe4/joueurs/${p.profile_id}`} className="font-medium hover:text-brand-text">
                        {p.name}
                      </Link>
                      {p.country && <span className="ml-2 text-xs text-muted-foreground uppercase">{p.country}</span>}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">{rankLevelLabel(p.rank_level)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{p.rating}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{p.games_count}</TableCell>
                    <TableCell className="text-right tabular-nums">{p.win_rate.toFixed(1).replace(".", ",")} %</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <nav aria-label="Pages" className="flex items-center justify-between text-sm">
        {page > 1 ? (
          <Link className="text-brand-text hover:underline" href={withParams(PATH, base, { page: String(page - 1) })}>
            ← Précédents
          </Link>
        ) : (
          <span />
        )}
        <span className="text-muted-foreground">
          Page {page} sur {pages.toLocaleString("fr-FR")}
        </span>
        {lb.next_page ? (
          <Link className="text-brand-text hover:underline" href={withParams(PATH, base, { page: String(page + 1) })}>
            Suivants →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}

export default function LeaderboardPage({ searchParams }: PageProps<"/[locale]/aoe4/classements">) {
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">Classements</h1>
      <Suspense fallback={<p className="text-muted-foreground">Chargement du classement…</p>}>
        <Board searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
