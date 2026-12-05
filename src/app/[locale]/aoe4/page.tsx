/* eslint-disable @next/next/no-img-element -- small static flags and unit icons */
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { mergeGames } from "@/games/aoe4/aoe4world/accounts";
import { getCivStats, summaryOrNull, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { civLabel, formatTime, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { tierList } from "@/games/aoe4/aoe4world/stats";
import { digestGame } from "@/games/aoe4/analysis/game-digest";
import { ratingTone } from "@/games/aoe4/analysis/rating";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { unitIcon, unitIconMap } from "@/games/aoe4/data/unit-icons";
import { aoe4Tournaments } from "@/esport/liquipedia/client";
import { wikiPage } from "@/esport/liquipedia/player";
import { tierRank } from "@/esport/liquipedia/tournaments";
import { dateRange, tournamentHref } from "@/esport/components/format";
import { Autocomplete } from "@/components/common/autocomplete";
import { cn } from "@/lib/utils";

export const metadata = { title: "Age of Empires IV" };

const CARD = "rounded-xl border border-border bg-gradient-to-b from-muted/60 to-card";

function Head({ title, href, more }: { title: string; href: string; more: string }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="text-[26px] font-bold tracking-tight">{title}</h2>
      <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-brand-text hover:underline">
        {more} <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}

const TONE = { good: "text-success", mid: "text-mustard", low: "text-danger" } as const;

async function LastGames() {
  const ids = await myProfiles();
  if (ids.length === 0) return null;
  const lists = await Promise.all(
    ids.map(async (id) => ({ account: id, games: (await getPlayerGames(id, { limit: 6 }).catch(() => ({ games: [] }))).games })),
  );
  // Finished games only: one still being played has no result yet.
  const last = mergeGames(lists)
    .filter((g) => g.me?.result === "win" || g.me?.result === "loss")
    .slice(0, 4);
  if (last.length === 0) return null;
  const [icons, digests] = await Promise.all([
    unitIconMap(),
    Promise.all(last.map((g) => summaryOrNull(g.account, g.game.game_id).then((s) => (s ? digestGame(s, g.account) : null)).catch(() => null))),
  ]);

  return (
    <section>
      <Head title="Tes 4 dernières parties" href="/aoe4/progression" more="Tout mon historique" />
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {last.map(({ game, account, me }, i) => {
          const win = me?.result === "win";
          const loss = me?.result === "loss";
          const diff = me?.mmr_diff ?? me?.rating_diff ?? null;
          const d = digests[i];
          return (
            <Link
              key={game.game_id}
              href={`/aoe4/joueurs/${account}/parties/${game.game_id}`}
              className={cn(
                CARD,
                "relative overflow-hidden p-[18px] pl-[22px] transition-[transform,box-shadow] duration-150 hover:-translate-y-1 motion-reduce:hover:translate-y-0",
                "before:absolute before:inset-y-0 before:left-0 before:w-1",
                win && "before:bg-success before:shadow-[0_0_16px_var(--success)] hover:shadow-[0_0_0_1px_rgb(20_196_180/0.4),0_12px_30px_rgb(20_196_180/0.12)]",
                loss && "before:bg-danger before:shadow-[0_0_16px_var(--danger)] hover:shadow-[0_0_0_1px_rgb(255_106_85/0.4),0_12px_30px_rgb(255_106_85/0.12)]",
              )}
            >
              <span className="flex items-center justify-between">
                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 text-[13px] font-extrabold",
                    win ? "bg-success/15 text-success" : loss ? "bg-danger/15 text-danger" : "bg-muted text-muted-foreground",
                  )}
                >
                  {win ? "Victoire" : loss ? "Défaite" : "—"}
                </span>
                <span className="text-[13px] text-muted-foreground">
                  {new Date(game.started_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", timeZone: "Europe/Paris" })} ·{" "}
                  <span className="font-mono tabular-nums">{formatTime(game.duration)}</span>
                </span>
              </span>
              <span className="mt-3.5 flex items-center gap-2.5 font-semibold">
                {me && (
                  <img
                    src={flagSrc(me.civilization)}
                    alt={civLabel(me.civilization)}
                    title={civLabel(me.civilization)}
                    width={30}
                    height={20}
                    className="h-5 w-[30px] rounded-[2px] object-cover"
                  />
                )}
                <span className="truncate">{game.map}</span>
              </span>
              <span className="block text-[13px] text-muted-foreground">{modeLabel(game.kind)}</span>
              <span className="my-3.5 flex h-[34px] gap-1.5">
                {d?.topUnits.map((u) => {
                  const src = unitIcon(icons, u.key, me?.civilization);
                  return src ? (
                    <img key={u.key} src={src} alt={u.label} title={`${u.count} × ${u.label}`} width={34} height={34} className="size-[34px] rounded-md border border-border" />
                  ) : null;
                })}
              </span>
              <span className="flex items-end justify-between border-t border-border pt-3">
                <span className="flex flex-col">
                  <small className="text-[11px] text-muted-foreground">Note 1DIFF</small>
                  <b className={cn("font-mono text-[28px] leading-none font-extrabold", d?.rating != null ? TONE[ratingTone(d.rating)] : "text-muted-foreground")}>
                    {d?.rating ?? "—"}
                  </b>
                </span>
                {diff !== null && (
                  <span className={cn("font-mono text-sm font-bold tabular-nums", diff > 0 ? "text-success" : diff < 0 ? "text-danger" : "text-muted-foreground")}>
                    {diff > 0 ? "+" : diff < 0 ? "−" : ""}
                    {Math.abs(diff)} MMR
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

const TIER_BG: Record<string, string> = { S: "bg-brand", A: "bg-mustard", B: "bg-[#cdb597]" };

async function TierPreview() {
  const { tiers } = tierList((await getCivStats("rm_solo")).data);
  return (
    <div className="divide-y divide-border px-5 pb-3.5">
      {tiers
        .filter((t) => ["S", "A", "B"].includes(t.tier) && t.civs.length > 0)
        .map((t) => (
          <div key={t.tier} className="grid grid-cols-[44px_1fr] items-center gap-3.5 py-3">
            <span className={cn("grid size-11 place-items-center rounded-lg text-xl font-black text-[#120904]", TIER_BG[t.tier])}>{t.tier}</span>
            <div className="flex flex-wrap gap-2.5">
              {t.civs.slice(0, 5).map((c) => (
                <Link
                  key={c.civilization}
                  href={`/aoe4/encyclopedie/civilisations/${c.civilization}`}
                  className="flex items-center gap-2 rounded-lg bg-muted py-1.5 pr-2.5 pl-1.5 text-[13px] transition-transform hover:-translate-y-0.5"
                >
                  <img
                    src={flagSrc(c.civilization)}
                    alt={civLabel(c.civilization)}
                    title={civLabel(c.civilization)}
                    width={36}
                    height={24}
                    className="h-6 w-9 rounded-[2px] object-cover"
                  />
                  <span className="font-mono tabular-nums">{c.win_rate.toFixed(1).replace(".", ",")} %</span>
                </Link>
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}

async function TournamentsBox() {
  const data = await aoe4Tournaments();
  if (!data) return <p className="text-sm text-muted-foreground">Liquipedia ne répond pas pour l&apos;instant.</p>;
  const major = (t: { tier: string }) => tierRank(t.tier) < 3;
  const live = [...data.ongoing.filter(major), ...data.ongoing.filter((t) => !major(t))][0];
  const next = data.upcoming.slice(0, 3);
  const letter = (tier: string) => (tier.match(/^([SABCD])-Tier$/) ?? tier.match(/\(\s*([SABCD])\s*\)/))?.[1] ?? tier.slice(0, 1);
  return (
    <>
      {live && (
        <Link
          href={tournamentHref(wikiPage(live.url) ?? "")}
          className="block rounded-[10px] border border-pink/35 bg-gradient-to-br from-pink/20 to-brand/10 p-[18px]"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-pink-text">
            <i aria-hidden className="size-2 animate-pulse rounded-full bg-pink shadow-[0_0_10px_var(--pink)]" />
            En direct
          </span>
          <b className="mt-1.5 mb-0.5 block text-[19px]">{live.name}</b>
          <span className="text-[13px] text-muted-foreground">{[dateRange(live.start, live.end), live.prize].filter(Boolean).join(" · ")}</span>
        </Link>
      )}
      {next.map((t) => (
        <Link
          key={t.url}
          href={tournamentHref(wikiPage(t.url) ?? "")}
          className="grid grid-cols-[92px_1fr_auto] items-center gap-3 border-t border-border py-2.5 text-sm hover:text-brand-text"
        >
          <span className="text-[13px] text-muted-foreground">{dateRange(t.start, t.start) ?? t.dates}</span>
          <span className="truncate">{t.name}</span>
          <span className={cn("rounded-[5px] bg-muted px-1.5 py-0.5 text-[11px] font-extrabold", letter(t.tier) === "S" ? "text-brand-text" : "text-mustard")}>
            {letter(t.tier)}
          </span>
        </Link>
      ))}
      {!live && next.length === 0 && <p className="text-sm text-muted-foreground">Aucun tournoi en cours ni annoncé.</p>}
    </>
  );
}

const Loading = () => <p className="px-5 py-4 text-sm text-muted-foreground">Chargement…</p>;

export default function Aoe4Home() {
  return (
    <div className="space-y-14">
      <section className="pt-6 text-center sm:pt-10">
        <h1 className="mb-6 text-4xl font-extrabold tracking-tight sm:text-[52px]">Qui veux-tu analyser&nbsp;?</h1>
        <form action="/aoe4/recherche" role="search" className="mx-auto flex max-w-[1040px] items-center gap-2.5">
          <Autocomplete
            source="joueurs-aoe4"
            label="Pseudo ou lien aoe4world"
            placeholder="Pseudo ou lien aoe4world"
            className="flex-1"
            inputClassName="h-[72px] rounded-[14px] border border-info bg-info-surface px-6 text-xl shadow-[0_0_0_6px_color-mix(in_srgb,var(--info)_12%,transparent),0_20px_60px_rgb(0_0_0/0.3)] placeholder:text-muted-foreground focus:shadow-[0_0_0_6px_color-mix(in_srgb,var(--info)_28%,transparent),0_20px_60px_rgb(0_0_0/0.3)] focus:outline-none"
          />
          <button className="btn-press h-[52px] shrink-0 bg-brand px-6 font-bold text-on-brand">Chercher</button>
        </form>
      </section>

      <Suspense fallback={null}>
        <LastGames />
      </Suspense>

      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className={CARD}>
          <div className="px-5 pt-5">
            <Head title="Tier list" href="/aoe4/civilisations" more="Tier list complète" />
            <p className="-mt-2 text-xs text-muted-foreground">1v1 classé</p>
          </div>
          <Suspense fallback={<Loading />}>
            <TierPreview />
          </Suspense>
        </div>
        <div className={cn(CARD, "flex flex-col gap-3 p-5")}>
          <Head title="Tournois" href="/aoe4/esport" more="E-sport AoE IV" />
          <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement…</p>}>
            <TournamentsBox />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
