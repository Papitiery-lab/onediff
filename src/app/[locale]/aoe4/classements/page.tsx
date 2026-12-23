import { EmptyState } from "@/components/common/empty-state";
import { PageBand } from "@/components/common/page-band";
import { CountryFlag } from "@/components/common/country-flag";
import { seoPage } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { Autocomplete } from "@/components/common/autocomplete";
import { Suspense } from "react";
import { getLeaderboard } from "@/games/aoe4/aoe4world/client";
import { LEADERBOARD_MODES, modeOptionLabel, rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import { getLocale, getTranslations } from "next-intl/server";
import { RankBadge } from "@/games/aoe4/components/rank-badge";
import { intlLocale, pct, type Lang } from "@/i18n/format";
import type { Metadata } from "next";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const generateMetadata = (): Promise<Metadata> => seoPage("boards", PATH);

type Search = { mode?: string; page?: string; q?: string };
const PATH = "/aoe4/classements";

async function Board({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Boards");
  const nf = new Intl.NumberFormat(intlLocale(lang));
  const mode = LEADERBOARD_MODES.some((m) => m.id === sp.mode) ? sp.mode! : "rm_solo";
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), 200);
  const q = sp.q?.trim() || undefined;
  const base = { mode: mode === "rm_solo" ? undefined : mode, q };
  const lb = await getLeaderboard(mode, { page, query: q && q.length >= 3 ? q : undefined });
  const pages = Math.max(1, Math.ceil(lb.total_count / lb.per_page));

  return (
    <>
      <FilterLinks
        label={t("mode")}
        current={mode}
        items={LEADERBOARD_MODES.map((m) => ({
          value: m.id,
          label: modeOptionLabel(m, lang),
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
          label={t("searchLabel")}
          placeholder={t("searchLabel")}
          className="flex-1"
          inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
        />
        <button className="h-10 rounded-md bg-brand px-4 text-sm font-medium text-on-brand hover:bg-brand/90">{t("search")}</button>
      </form>
      <p className="text-sm text-muted-foreground">
        {(() => { const m = LEADERBOARD_MODES.find((x) => x.id === mode); return m ? modeOptionLabel(m, lang) : lb.name; })()}
        {lb.season ? ` · ${t("season", { n: lb.season })}` : ""} · {t("players", { count: nf.format(lb.total_count) })}
      </p>

      {lb.players.length === 0 ? (
        <EmptyState>{t("noPlayer")}</EmptyState>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-right">#</TableHead>
                  <TableHead>{t("player")}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t("rank")}</TableHead>
                  <TableHead className="text-right">Elo</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">{t("games")}</TableHead>
                  <TableHead className="text-right">{t("wins")}</TableHead>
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
                      {p.country && <span className="ml-2 inline-flex align-middle"><CountryFlag code={p.country} /></span>}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span className="flex items-center gap-2" title={rankLevelLabel(p.rank_level, lang) ?? undefined}>
                        <RankBadge level={p.rank_level} size={22} />
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{p.rating}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{p.games_count}</TableCell>
                    <TableCell className={`text-right font-mono tabular-nums ${p.win_rate >= 50 ? "text-success" : "text-danger"}`}>{pct(p.win_rate, lang)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <nav aria-label={t("pages")} className="flex items-center justify-between text-sm">
        {page > 1 ? (
          <Link className="text-brand-text hover:underline" href={withParams(PATH, base, { page: String(page - 1) })}>
            {t("prev")}
          </Link>
        ) : (
          <span />
        )}
        <span className="text-muted-foreground">
          {t("pageOf", { page, total: nf.format(pages) })}
        </span>
        {lb.next_page ? (
          <Link className="text-brand-text hover:underline" href={withParams(PATH, base, { page: String(page + 1) })}>
            {t("next")}
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}

export default async function LeaderboardPage({ searchParams }: PageProps<"/[locale]/aoe4/classements">) {
  const t = await getTranslations("Aoe4Boards");
  return (
    <section className="space-y-5">
      <PageBand tone="aoe4" title={t("title")} />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Board searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
