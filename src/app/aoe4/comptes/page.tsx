import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ChevronRight, X } from "lucide-react";
import { getPlayer, getPlayerGames, searchPlayers, SUMMARY_PROFILES } from "@/games/aoe4/aoe4world/client";
import { RestoreMyAccounts, SyncMyAccounts } from "@/games/aoe4/components/my-accounts";
import { civTotals, mergeGames, parseProfileIds, totalsByMode } from "@/games/aoe4/aoe4world/accounts";
import { civLabel, formatTime, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata = { title: "Comptes réunis" };

type Search = { ids?: string; ajout?: string; compte?: string; mode?: string; page?: string };
const PATH = "/aoe4/comptes";

function AddForm({ ids }: { ids: number[] }) {
  return (
    <form action={PATH} className="flex max-w-xl flex-wrap gap-2">
      <input type="hidden" name="ids" value={ids.join(",")} />
      <input
        name="ajout"
        required
        aria-label="Pseudo, lien aoe4world ou identifiant du compte à ajouter"
        placeholder="Pseudo, lien aoe4world ou identifiant du compte à ajouter"
        className="h-10 min-w-0 flex-1 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
      />
      <button className="h-10 rounded-md bg-amber-400 px-4 text-sm font-medium text-zinc-950 hover:bg-amber-300">Ajouter</button>
    </form>
  );
}

/** Several players match the pseudo: let the user pick one. */
function Choice({
  pseudo,
  ids,
  candidates,
  searched,
}: {
  pseudo: string;
  ids: number[];
  candidates: { profile_id: number; name: string; country?: string | null }[];
  searched: boolean;
}) {
  if (!searched) return null;
  if (candidates.length === 0)
    return <p className="text-sm text-rose-400">Aucun nouveau joueur trouvé pour « {pseudo} ».</p>;
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-sm">Plusieurs joueurs s&apos;appellent « {pseudo} » : lequel ajouter ?</CardTitle>
      </CardHeader>
      <CardContent className="divide-y divide-border">
        {candidates.map((p) => (
          <Link
            key={p.profile_id}
            href={`${PATH}?ids=${[...ids, p.profile_id].join(",")}`}
            className="flex items-center justify-between gap-3 py-2 text-sm hover:text-amber-400"
          >
            <span className="min-w-0 truncate">{p.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {p.country?.toUpperCase()} · #{p.profile_id}
            </span>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

async function Accounts({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const current = parseProfileIds([sp.ids ?? ""]);
  const added = parseProfileIds([sp.ajout ?? ""]);
  // Not an id or a link: look the pseudo up.
  const pseudo = sp.ajout?.trim() ?? "";
  let candidates: { profile_id: number; name: string; country?: string | null }[] = [];
  if (added.length === 0 && pseudo.length >= 3) {
    const found = (await searchPlayers(pseudo).catch(() => ({ players: [] }))).players.filter(
      (p) => !current.includes(p.profile_id),
    );
    if (found.length === 1) added.push(found[0].profile_id);
    else candidates = found.slice(0, 10);
  }
  const ids = parseProfileIds([[...current, ...added].join(",")]);
  const choice = (
    <Choice pseudo={pseudo} ids={ids} candidates={candidates} searched={added.length === 0 && pseudo.length > 0} />
  );
  if (ids.length === 0) {
    return (
      <>
        {sp.ids === undefined && !sp.ajout ? <RestoreMyAccounts /> : <SyncMyAccounts ids={[]} />}
        {choice}
        <p className="max-w-xl text-muted-foreground">
          Réunis plusieurs comptes AoE IV pour voir leur historique et leurs statistiques ensemble. Colle le lien aoe4world ou
          l&apos;identifiant de chaque compte.
        </p>
        <AddForm ids={[]} />
        <Link
          href="/aoe4/comptes?ids=8916202,22906154"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-amber-400"
        >
          Voir un exemple : les deux comptes de Papitiery <ArrowRight className="size-3.5" />
        </Link>
      </>
    );
  }

  const players = (await Promise.all(ids.map((id) => getPlayer(id).catch(() => null)))).filter((p) => p !== null);
  const valid = players.map((p) => p.profile_id);
  const account = valid.find((id) => String(id) === sp.compte);
  const mode = sp.mode && /^(rm|qm)_\w+$/.test(sp.mode) ? sp.mode : undefined;
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), 50);
  const shown = account ? [account] : valid;
  const lists = await Promise.all(
    shown.map(async (id) => ({ account: id, games: (await getPlayerGames(id, { limit: 20, page, leaderboard: mode })).games })),
  );
  const games = mergeGames(lists);
  const totals = totalsByMode(account ? players.filter((p) => p.profile_id === account) : players);
  const civs = civTotals(games);
  const nameOf = new Map(players.map((p) => [p.profile_id, p.name]));
  const base = { ids: valid.join(","), compte: account ? String(account) : undefined, mode };
  const allGames = totals.reduce((s, t) => s + t.games, 0);
  const allWins = totals.reduce((s, t) => s + t.wins, 0);

  return (
    <>
      <SyncMyAccounts ids={valid} />
      {choice}
      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {players.map((p) => (
            <span key={p.profile_id} className="inline-flex items-center gap-2 rounded-md border border-border bg-card py-1.5 pr-1.5 pl-3 text-sm">
              <Link href={`/aoe4/joueurs/${p.profile_id}`} className="font-medium hover:text-amber-400">
                {p.name}
              </Link>
              <Link
                href={`${PATH}?ids=${valid.filter((i) => i !== p.profile_id).join(",")}`}
                aria-label={`Retirer ${p.name}`}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </Link>
            </span>
          ))}
        </div>
        <AddForm ids={valid} />
        <p className="text-xs text-muted-foreground">Tes comptes sont gardés dans ce navigateur. Pour les retrouver ailleurs, garde cette page en favori : l&apos;adresse les contient.</p>
      </section>

      {players.length > 1 && (
        <FilterLinks
          label="Compte"
          current={account ? String(account) : "all"}
          items={[
            { value: "all", label: "Tous les comptes", href: withParams(PATH, base, { compte: undefined, page: undefined }) },
            ...players.map((p) => ({
              value: String(p.profile_id),
              label: p.name,
              href: withParams(PATH, base, { compte: String(p.profile_id), page: undefined }),
            })),
          ]}
        />
      )}

      <section className="grid gap-3 sm:grid-cols-3">
        <Card size="sm">
          <CardHeader>
            <p className="text-xs text-muted-foreground">Parties, tous modes</p>
            <CardTitle className="text-3xl font-semibold tabular-nums">{allGames.toLocaleString("fr-FR")}</CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <p className="text-xs text-muted-foreground">Taux de victoire</p>
            <CardTitle className="text-3xl font-semibold tabular-nums">{allGames ? ((100 * allWins) / allGames).toFixed(1) : "—"} %</CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <p className="text-xs text-muted-foreground">Civilisation la plus jouée (parties affichées)</p>
            <CardTitle className="text-xl font-semibold">{civs[0] ? civLabel(civs[0].civilization) : "—"}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Par mode</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mode</TableHead>
                <TableHead className="text-right">Meilleur Elo</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Max</TableHead>
                <TableHead className="text-right">Parties</TableHead>
                <TableHead className="text-right">Victoires</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {totals.map((t) => (
                <TableRow key={t.mode}>
                  <TableCell>{modeLabel(t.mode)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {t.bestRating ?? "—"}
                    {players.length > 1 && !account && t.bestBy && <span className="block text-xs text-muted-foreground">{t.bestBy}</span>}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums text-muted-foreground sm:table-cell">{t.maxRating ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{t.games}</TableCell>
                  <TableCell className="text-right tabular-nums">{t.winRate.toFixed(1)} %</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {civs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Civilisations sur les parties affichées</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
            {civs.map((c) => (
              <div key={c.civilization} className="flex justify-between py-1 text-sm">
                <span>{civLabel(c.civilization)}</span>
                <span className="tabular-nums text-muted-foreground">
                  {c.games} parties · {c.winRate.toFixed(0)} %
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Historique commun</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FilterLinks
            label="Mode de jeu"
            current={mode ?? "all"}
            items={[
              { value: "all", label: "Tous les modes", href: withParams(PATH, base, { mode: undefined, page: undefined }) },
              ...totals.map((t) => ({ value: t.mode, label: modeLabel(t.mode), href: withParams(PATH, base, { mode: t.mode, page: undefined }) })),
            ]}
          />
          {games.length === 0 && <p className="py-4 text-sm text-muted-foreground">Aucune partie.</p>}
          <div className="divide-y divide-border">
            {games.map(({ game: g, account: acc, me }) => (
              <Link key={g.game_id} href={`/aoe4/joueurs/${acc}/parties/${g.game_id}`} className="group flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                <Badge variant="outline" className={me?.result === "win" ? "border-emerald-600 text-emerald-400" : "border-rose-700 text-rose-400"}>
                  {me?.result === "win" ? "Victoire" : me?.result === "loss" ? "Défaite" : "?"}
                </Badge>
                <span className="font-medium">{me ? civLabel(me.civilization) : ""}</span>
                <span className="text-muted-foreground">
                  {modeLabel(g.kind)} · {g.map} · {formatTime(g.duration)}
                </span>
                {players.length > 1 && <span className="text-xs text-muted-foreground">{nameOf.get(acc)}</span>}
                <span className="text-muted-foreground">{new Date(g.started_at).toLocaleDateString("fr-FR")}</span>
                <span className="ml-auto inline-flex items-center gap-1 text-amber-400 opacity-70 group-hover:opacity-100">
                  {SUMMARY_PROFILES.has(acc) ? "Analyser" : "Détails"} <ChevronRight className="size-4" />
                </span>
              </Link>
            ))}
          </div>
          <nav aria-label="Pages" className="flex items-center justify-between pt-2 text-sm">
            {page > 1 ? (
              <Link className="text-amber-400 hover:underline" href={withParams(PATH, base, { page: String(page - 1) })}>
                ← Plus récentes
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted-foreground">Page {page}</span>
            {lists.some((l) => l.games.length === 20) ? (
              <Link className="text-amber-400 hover:underline" href={withParams(PATH, base, { page: String(page + 1) })}>
                Plus anciennes →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </CardContent>
      </Card>
    </>
  );
}

export default function AccountsPage({ searchParams }: PageProps<"/aoe4/comptes">) {
  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">Comptes réunis</h1>
      <Suspense fallback={<p className="text-muted-foreground">Chargement des comptes…</p>}>
        <Accounts searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
