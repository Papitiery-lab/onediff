import { mapName } from "@/games/aoe4/maps/maps";
import { PageBand } from "@/components/common/page-band";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { intlLocale, pct, type Lang } from "@/i18n/format";
import type { Metadata } from "next";
import { ResultMark } from "@/components/common/result-mark";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { RemoveChipLink } from "@/components/common/removable-chip";
import { Autocomplete } from "@/components/common/autocomplete";
import { getPlayer, getPlayerGames, searchPlayers } from "@/games/aoe4/aoe4world/client";
import { RestoreMyAccounts, SyncMyAccounts } from "@/games/aoe4/components/my-accounts";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { civTotals, mergeGames, parseProfileIds, totalsByMode } from "@/games/aoe4/aoe4world/accounts";
import { civLabel, formatTime, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Aoe4Accounts");
  return { title: t("title") };
}

type Search = { ids?: string; ajout?: string; compte?: string; mode?: string; page?: string };
const PATH = "/aoe4/comptes";

function AddForm({ ids }: { ids: number[] }) {
  const t = useTranslations("Aoe4Accounts");
  return (
    <form action={PATH} className="flex max-w-xl flex-wrap gap-2">
      <input type="hidden" name="ids" value={ids.join(",")} />
      <Autocomplete
        source="joueurs-aoe4"
        name="ajout"
        pick="submit"
        firstOnEnter
        type="text"
        label={t("addLabel")}
        placeholder={t("addLabel")}
        className="min-w-0 flex-1"
        inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
      />
      <button className="h-10 rounded-md bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand/90">{t("add")}</button>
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
  const t = useTranslations("Aoe4Accounts");
  if (!searched) return null;
  if (candidates.length === 0)
    return <p className="text-sm text-danger">{t("noneNew", { q: pseudo })}</p>;
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-sm">{t("which", { q: pseudo })}</CardTitle>
      </CardHeader>
      <CardContent className="divide-y divide-border">
        {candidates.map((p) => (
          <Link
            key={p.profile_id}
            href={`${PATH}?ids=${[...ids, p.profile_id].join(",")}`}
            className="flex items-center justify-between gap-3 py-2 text-sm hover:text-brand-text"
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
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Accounts");
  // Opened from "Moi" with no list: a signed-in player sees the accounts linked to their 1DIFF account,
  // not an older list kept in this browser.
  const fresh = sp.ids === undefined && !sp.ajout;
  const current = fresh ? await myProfiles() : parseProfileIds([sp.ids ?? ""]);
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
        {fresh ? <RestoreMyAccounts /> : <SyncMyAccounts ids={[]} />}
        {choice}
        <p className="max-w-xl text-muted-foreground">
          {t("intro")}
        </p>
        <AddForm ids={[]} />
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
  const allGames = totals.reduce((s, x) => s + x.games, 0);
  const allWins = totals.reduce((s, x) => s + x.wins, 0);

  return (
    <>
      <SyncMyAccounts ids={valid} />
      {choice}
      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {players.map((p) => (
            <span key={p.profile_id} data-removable="chip" className="inline-flex items-center gap-2 rounded-md border border-border bg-card py-1.5 pr-1.5 pl-3 text-sm">
              <Link href={`/aoe4/joueurs/${p.profile_id}`} className="font-medium hover:text-brand-text">
                {p.name}
              </Link>
              <RemoveChipLink
                href={`${PATH}?ids=${valid.filter((i) => i !== p.profile_id).join(",")}`}
                label={t("remove", { name: p.name })}
                done={t("removed", { name: p.name })}
              />
            </span>
          ))}
        </div>
        <AddForm ids={valid} />
        <p className="text-xs text-muted-foreground">{t("kept")}</p>
      </section>

      {players.length > 1 && (
        <FilterLinks
          label={t("account")}
          current={account ? String(account) : "all"}
          items={[
            { value: "all", label: t("allAccounts"), href: withParams(PATH, base, { compte: undefined, page: undefined }) },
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
            <p className="text-xs text-muted-foreground">{t("gamesAll")}</p>
            <CardTitle className="score text-3xl tabular-nums">{allGames.toLocaleString(intlLocale(lang))}</CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <p className="text-xs text-muted-foreground">{t("winRate")}</p>
            <CardTitle className="score text-3xl tabular-nums">{allGames ? pct((100 * allWins) / allGames, lang) : "—"}</CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <p className="text-xs text-muted-foreground">{t("topCiv")}</p>
            <CardTitle className="text-xl font-semibold">{civs[0] ? civLabel(civs[0].civilization, lang) : "—"}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>{t("byMode")}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("mode")}</TableHead>
                <TableHead className="text-right">{t("bestElo")}</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Max</TableHead>
                <TableHead className="text-right">{t("games")}</TableHead>
                <TableHead className="text-right">{t("wins")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {totals.map((row) => (
                <TableRow key={row.mode}>
                  <TableCell>{modeLabel(row.mode, lang)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.bestRating ?? "—"}
                    {players.length > 1 && !account && row.bestBy && <span className="block text-xs text-muted-foreground">{row.bestBy}</span>}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums text-muted-foreground sm:table-cell">{row.maxRating ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.games}</TableCell>
                  <TableCell className="text-right tabular-nums">{pct(row.winRate, lang)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {civs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{t("civsShown")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
            {civs.map((c) => (
              <div key={c.civilization} className="flex justify-between py-1 text-sm">
                <span>{civLabel(c.civilization, lang)}</span>
                <span className="tabular-nums text-muted-foreground">
                  {t("civGames", { count: c.games, rate: pct(c.winRate, lang, 0) })}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("shared")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FilterLinks
            label={t("gameMode")}
            current={mode ?? "all"}
            items={[
              { value: "all", label: t("allModes"), href: withParams(PATH, base, { mode: undefined, page: undefined }) },
              ...totals.map((row) => ({ value: row.mode, label: modeLabel(row.mode, lang), href: withParams(PATH, base, { mode: row.mode, page: undefined }) })),
            ]}
          />
          {games.length === 0 && <p className="py-4 text-sm text-muted-foreground">{t("noGames")}</p>}
          <div className="divide-y divide-border">
            {games.map(({ game: g, account: acc, me }) => (
              <Link key={g.game_id} href={`/aoe4/joueurs/${acc}/parties/${g.game_id}`} className="group flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                <ResultMark result={me?.result} />
                <span className="font-medium">{me ? civLabel(me.civilization, lang) : ""}</span>
                <span className="text-muted-foreground">
                  {modeLabel(g.kind, lang)} · {mapName(g.map, lang)} · {formatTime(g.duration, lang)}
                </span>
                {players.length > 1 && <span className="text-xs text-muted-foreground">{nameOf.get(acc)}</span>}
                <span className="text-muted-foreground">{new Date(g.started_at).toLocaleDateString(intlLocale(lang))}</span>
                <span className="ml-auto inline-flex items-center gap-1 text-brand-text opacity-70 group-hover:opacity-100">
                  {t("analyze")} <ChevronRight className="size-4" />
                </span>
              </Link>
            ))}
          </div>
          <nav aria-label={t("pages")} className="flex items-center justify-between pt-2 text-sm">
            {page > 1 ? (
              <Link className="text-brand-text hover:underline" href={withParams(PATH, base, { page: String(page - 1) })}>
                {t("newer")}
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted-foreground">{t("page", { n: page })}</span>
            {lists.some((l) => l.games.length === 20) ? (
              <Link className="text-brand-text hover:underline" href={withParams(PATH, base, { page: String(page + 1) })}>
                {t("older")}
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

export default async function AccountsPage({ searchParams }: PageProps<"/[locale]/aoe4/comptes">) {
  const t = await getTranslations("Aoe4Accounts");
  return (
    <section className="space-y-6">
      <PageBand tone="aoe4" title={t("title")} />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Accounts searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
