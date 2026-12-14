"use client";

import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { RankBadge } from "@/games/aoe4/components/rank-badge";
import { cn } from "@/lib/utils";
import { teamPlanHref, type LivePlayer, type LiveView } from "./live";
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
 * Both ranked ladders, always: solo first and bigger, then team, then the two seasons before
 * in small (Martin, 06/12). Falls back to the game's ladder when the profile is unknown.
 */
function Ladders({ p, t }: { p: LivePlayer; t: LiveTexts }) {
  const current = p.ladders.filter((l) => l.current);
  const past = p.ladders.filter((l) => !l.current);
  if (!current.length)
    return (
      <p className="text-sm text-muted-foreground">
        {rankLevelLabel(p.rankLevel) ?? t.unranked}
        {p.rating != null && <span className="tabular-nums"> · {p.rating}</span>}
      </p>
    );
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {current.map((l) => {
          const solo = l.ladder === "rm_solo";
          return (
            <span key={l.ladder} className={cn("flex items-center gap-1.5", solo ? "text-sm" : "text-xs text-muted-foreground")}>
              <RankBadge level={l.rankLevel ?? "unranked"} size={solo ? 28 : 20} label={false} />
              <span>
                <span className="font-medium">{solo ? t.solo : t.team}</span> {rankLevelLabel(l.rankLevel) ?? t.unranked}
                {l.rating != null && <span className="tabular-nums"> · {l.rating}</span>}
              </span>
            </span>
          );
        })}
      </div>
      {past.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          <span>{t.past}</span>
          {past.map((l) => (
            <span key={`${l.ladder}-${l.season}`} className="flex items-center gap-1">
              <RankBadge level={l.rankLevel ?? "unranked"} size={14} label={false} />
              {l.ladder === "rm_solo" ? t.solo : t.team} {l.season != null ? t.season(l.season) : ""}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

function OpponentCard({ p, t }: { p: LivePlayer; t: LiveTexts }) {
  const streak = p.streak >= 3 ? t.streakWin(p.streak) : p.streak <= -3 ? t.streakLoss(-p.streak) : null;
  const solo = p.ladders.find((l) => l.current && l.ladder === "rm_solo");
  return (
    <li className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <RankBadge level={(solo ? solo.rankLevel : p.rankLevel) ?? "unranked"} size={40} label={false} />
        <div className="min-w-0 flex-1 space-y-1">
          <Link href={`/aoe4/joueurs/${p.profileId}`} className="block truncate text-lg font-bold hover:text-brand-text">
            {p.name}
          </Link>
          <Ladders p={p} t={t} />
        </div>
        {p.country && <span className="font-pixel text-xs uppercase text-muted-foreground">{p.country}</span>}
      </div>

      <div className="flex items-center gap-2">
        <Flag civ={p.civilization} />
        <div className="min-w-0 text-sm">
          <p className="font-medium">
            {civLabel(p.civilization)}
            {p.randomCiv && <span className="text-muted-foreground"> · {t.random}</span>}
          </p>
          {p.civGames != null && <p className="text-xs text-muted-foreground">{t.civRecord(p.civGames, p.civWinRate)}</p>}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg border border-border px-2 py-1">
          <dt className="font-pixel text-xs uppercase text-muted-foreground">{t.winRate}</dt>
          <dd className="font-pixel text-lg tabular-nums">{p.winRate != null ? `${p.winRate}\u00a0%` : "–"}</dd>
        </div>
        <div className="rounded-lg border border-border px-2 py-1">
          <dt className="font-pixel text-xs uppercase text-muted-foreground">{t.games}</dt>
          <dd className="font-pixel text-lg tabular-nums">{p.games}</dd>
        </div>
      </dl>

      {p.topCivs.length > 0 && (
        <div className="space-y-1">
          <p className="font-pixel text-xs uppercase text-muted-foreground">{t.favorites}</p>
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {p.topCivs.map((c) => (
              <li key={c.civilization} className="flex items-center gap-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={flagSrc(c.civilization)} alt="" width={104} height={56} className="h-3 w-auto" />
                {civLabel(c.civilization)} <span className="text-muted-foreground tabular-nums">{c.pickRate}{"\u00a0%"}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Form form={p.form} t={t} />
      {streak && <p className="text-xs text-muted-foreground">{streak}</p>}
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
          const res = await fetch(`/api/aoe4/partie-en-cours?ids=${key}`, { cache: "no-store" });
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
  }, [key]);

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

      {view && !ongoing && (
        <div className="rounded-xl flex items-center gap-3 border border-dashed border-border p-4">
          <span className="size-3 animate-pulse rounded-full bg-brand" aria-hidden />
          <div>
            <p className="font-bold">{t.waiting}</p>
            <p className="text-sm text-muted-foreground">{t.waitingHint}</p>
          </div>
        </div>
      )}

      <div className="rounded-xl space-y-2 border border-border bg-card p-4">
        <h2 className="font-bold">{t.overlay}</h2>
        <ol className="list-decimal space-y-0.5 pl-5 text-sm text-muted-foreground">
          {t.overlaySteps.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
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
