"use client";

import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { RankBadge } from "@/games/aoe4/components/rank-badge";
import { cn } from "@/lib/utils";
import { teamMmr, teamPlanHref, type LivePlayer, type LiveView } from "./live";
import { CountryFlag } from "@/components/common/country-flag";
import { LiveOverlay } from "./live-overlay";
import { LivePlan, usePlan } from "./live-plan";
import { LIVE_TEXTS, type LiveLang, type LiveTexts } from "./texts";

const EVERY_MS = 15_000;

function Flag({ civ }: { civ: string }) {
  return (
    // Tiny static image; next/image would add nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={flagSrc(civ)} alt="" width={104} height={56} className="h-6 w-auto shrink-0 border border-border" />
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function Form({ form, t }: { form: boolean[]; t: LiveTexts }) {
  if (form.length === 0) return null;
  return (
    <div className="flex items-center gap-2">
      <span className="whitespace-nowrap font-pixel text-xs uppercase text-muted-foreground">{t.form}</span>
      <span className="flex gap-0.5" aria-label={form.map((w) => (w ? "V" : "D")).join(" ")}>
        {form.map((w, i) => (
          <span key={i} className={cn("size-2.5", w ? "bg-success" : "bg-danger/70")} />
        ))}
      </span>
    </div>
  );
}

/**
 * Solo then team, one row each, aligned (Martin, 14/12): this season (badge, league, points), then up to 6 past
 * seasons, each a small badge over its season number. Falls back to the game's ladder when the profile is unknown.
 */
function Ladders({ p, t }: { p: LivePlayer; t: LiveTexts }) {
  const league = (level: string | null | undefined) => (!level || level === "unranked" ? t.unranked : (rankLevelLabel(level) ?? t.unranked));
  const rows = (["rm_solo", "rm_team"] as const).map((ladder) => ({
    ladder,
    current: p.ladders.find((l) => l.ladder === ladder && l.current),
    past: p.ladders.filter((l) => l.ladder === ladder && !l.current),
  })).filter((r) => r.current || r.past.length);
  if (!rows.length)
    return (
      <p className="text-sm text-muted-foreground">
        {league(p.rankLevel)}
        {p.rating != null && <span className="tabular-nums"> · {p.rating}</span>}
      </p>
    );
  return (
    <div className="grid grid-cols-[2.5rem_7.5rem_minmax(0,1fr)] sm:grid-cols-[3rem_8.5rem_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5 text-xs">
      {rows.map((r) => (
        <div key={r.ladder} className="contents">
          <span className="font-medium text-muted-foreground">{r.ladder === "rm_solo" ? t.solo : t.team}</span>
          <span className="flex min-w-0 items-center gap-1">
              <RankBadge level={r.current?.rankLevel ?? "unranked"} size={22} label={false} />
              <span className="truncate">
                {league(r.current?.rankLevel)}
                {r.current?.rating != null && <span className="tabular-nums text-muted-foreground"> · {r.current.rating}</span>}
              </span>
          </span>
          <span className="flex min-w-0 gap-0.5 overflow-hidden" aria-label={t.past}>
            {r.past.map((l) => (
              <span key={`${l.ladder}-${l.season}`} className="flex w-5 shrink-0 flex-col items-center leading-none text-muted-foreground" title={`${l.season != null ? t.season(l.season) : ""} · ${league(l.rankLevel)}`}>
                <RankBadge level={l.rankLevel ?? "unranked"} size={16} label={false} />
                <span className="text-[9px] tabular-nums">{l.season != null ? t.season(l.season) : ""}</span>
              </span>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * One opponent, compact and without repeats (Martin, 14/12): the civ they play by their name (not a rank badge),
 * their country's flag, the game's MMR, their record with this civ (and on the ladder only when it differs),
 * both ladders with the past seasons aligned, favourite civs and form.
 */
function OpponentCard({ p, t }: { p: LivePlayer; t: LiveTexts }) {
  const streak = p.streak >= 3 ? t.streakWin(p.streak) : p.streak <= -3 ? t.streakLoss(-p.streak) : null;
  const sameRecord = p.civGames != null && p.civGames === p.games;
  const others = p.topCivs.filter((c) => c.civilization !== p.civilization || p.topCivs.length > 1);
  return (
    <li className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <Flag civ={p.civilization} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2">
            <Link href={`/aoe4/joueurs/${p.profileId}`} className="truncate text-lg font-bold hover:text-brand-text">
              {p.name}
            </Link>
            {p.country && <CountryFlag code={p.country} />}
          </p>
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{civLabel(p.civilization)}</span>
            {p.randomCiv && <> · {t.random}</>}
            {p.civGames != null && <> · {t.civRecord(p.civGames, p.civWinRate)}</>}
          </p>
          {!sameRecord && p.games > 0 && <p className="text-xs text-muted-foreground">{t.allCivs(p.games, p.winRate)}</p>}
        </div>
        {p.mmr != null && (
          <p className="shrink-0 text-right leading-tight">
            <span className="block font-pixel text-lg tabular-nums">{p.mmr}</span>
            <span className="text-[10px] uppercase text-muted-foreground">{t.mmr}</span>
          </p>
        )}
      </div>

      <Ladders p={p} t={t} />

      {others.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="text-muted-foreground">{t.favorites}</span>
          {others.map((c) => (
            <span key={c.civilization} className="flex items-center gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={flagSrc(c.civilization)} alt="" width={104} height={56} className="h-3 w-auto" />
              {civLabel(c.civilization)} <span className="text-muted-foreground tabular-nums">{c.pickRate}{"\u00a0%"}</span>
            </span>
          ))}
        </p>
      )}

      {p.scout && p.scout.openings.length > 0 && (
        <div className="space-y-1 border-t border-border pt-3 text-xs">
          <p className="text-muted-foreground">{t.openingsSeen(p.scout.read)}</p>
          <p className="flex flex-wrap gap-x-3 gap-y-1">
            {p.scout.openings.map((o) => (
              <span key={o.key} className="font-medium">
                {o.label} <span className="tabular-nums text-muted-foreground">×{o.count}</span>
              </span>
            ))}
          </p>
          {p.scout.advice && (
            <p className="text-sm leading-snug">
              <span className="font-medium text-brand-text">{t.howToPlay} </span>
              {p.scout.advice}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Form form={p.form} t={t} />
        {streak && <span className="text-xs text-muted-foreground">{streak}</span>}
      </div>
    </li>
  );
}

function AllyRow({ p, me, t }: { p: LivePlayer; me: boolean; t: LiveTexts }) {
  return (
    <li className="flex items-center gap-2 text-sm">
      <Flag civ={p.civilization} />
      <Link href={`/aoe4/joueurs/${p.profileId}`} className="truncate font-medium hover:text-brand-text">
        {p.name}
      </Link>
      {me && <span className="text-xs text-muted-foreground">({t.you})</span>}
      <span className="ml-auto tabular-nums text-muted-foreground">{p.rating ?? "–"}</span>
    </li>
  );
}

/** Polls the current game every 15 s while the tab is visible, and shows who is in front. */
export function LivePanel({ ids, lang = "fr" }: { ids: number[]; lang?: LiveLang }) {
  const t = LIVE_TEXTS[lang];
  const [view, setView] = useState<LiveView | null>(null);
  const [failed, setFailed] = useState(false);
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const key = ids.join(",");

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") {
        try {
          const res = await fetch(`/api/aoe4/partie-en-cours?ids=${key}&lang=${lang}`, { cache: "no-store" });
          if (!res.ok) throw new Error(String(res.status));
          const v = (await res.json()) as LiveView;
          if (stop) return;
          setView(v);
          setFailed(false);
          setCheckedAt(Date.now());
        } catch {
          if (!stop) setFailed(true);
        }
      }
      if (!stop) timer = setTimeout(load, EVERY_MS);
    };
    load();
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [key, lang]);

  // Game clock.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const plan = usePlan(view, lang);
  const game = view?.game;
  const ongoing = view?.status === "ongoing";
  const elapsed = game ? (ongoing ? (now - Date.parse(game.startedAt)) / 1000 : (game.duration ?? 0)) : 0;

  return (
    <div className="space-y-6" aria-live="polite">
      {!view && !failed && <div className="h-40 animate-pulse border border-border bg-muted" />}
      {failed && <p className="text-sm text-danger">{t.error}</p>}

      {/* A quiet status line with the overlay button, so the game comes up (Martin, 14/12). */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {view && !ongoing && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" title={t.waitingHint}>
            <span className="size-2 animate-pulse rounded-full bg-brand" aria-hidden />
            {t.waiting}
          </p>
        )}
        <LiveOverlay view={view} plan={plan} elapsed={ongoing ? Math.max(0, elapsed) : 0} t={t} />
      </div>

      {game && view && (
        <section className="space-y-5">
          <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {ongoing ? (
              <span className="inline-flex items-center gap-1.5 bg-danger px-2 py-0.5 font-pixel text-xs uppercase text-white">
                <span className="size-2 animate-pulse rounded-full bg-white" aria-hidden />
                {t.live}
              </span>
            ) : (
              <span className="font-pixel text-xs uppercase text-muted-foreground">{t.lastGame}</span>
            )}
            <h2 className="text-2xl font-bold">{game.map}</h2>
            <span className="text-muted-foreground">{modeLabel(game.kind)}</span>
            <span className="font-pixel tabular-nums">{clock(Math.max(0, elapsed))}</span>
            {(teamMmr(view.allies) != null || teamMmr(view.opponents.flat()) != null) && (
              <span className="text-sm text-muted-foreground tabular-nums">{t.gameMmr(teamMmr(view.allies), teamMmr(view.opponents.flat()))}</span>
            )}
            {teamPlanHref(view) && (
              <Link href={teamPlanHref(view)!} className="text-sm font-medium text-info-text hover:underline">
                {t.plan} →
              </Link>
            )}
            {!ongoing && view.viewer && (
              <Link href={`/aoe4/joueurs/${view.viewer}/parties/${game.id}`} className="text-sm text-brand-text hover:underline">
                {t.analysis} →
              </Link>
            )}
          </header>

          {view.opponents.map((team, i) => (
            <div key={i} className="space-y-3">
              <h3 className="font-pixel text-xs uppercase text-muted-foreground">
                {view.opponents.length > 1 ? `${t.opponentTeam} ${i + 1}` : t.opponents}
              </h3>
              <ul className={cn("grid gap-4", team.length > 1 && "sm:grid-cols-2", team.length === 3 && "lg:grid-cols-3", team.length > 3 && "xl:grid-cols-4")}>
                {team.map((p) => (
                  <OpponentCard key={p.profileId} p={p} t={t} />
                ))}
              </ul>
            </div>
          ))}

          {/* Who is in front first, then the plan against them. */}
          <LivePlan view={view} lang={lang} plan={plan} />

          {view.allies.length > 0 && (
            <div className="max-w-md space-y-2">
              <h3 className="font-pixel text-xs uppercase text-muted-foreground">{t.allies}</h3>
              <ul className="space-y-1.5">
                {view.allies.map((p) => (
                  <AllyRow key={p.profileId} p={p} me={p.profileId === view.viewer} t={t} />
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <p className="text-xs text-muted-foreground">
        {t.source}
        {checkedAt && (
          <>
            {" "}
            {t.updated} {new Date(checkedAt).toLocaleTimeString(lang === "fr" ? "fr-FR" : "en-GB")}.
          </>
        )}
      </p>
    </div>
  );
}
