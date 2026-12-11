"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PictureInPicture2 } from "lucide-react";
import { usePip } from "@/games/aoe4/components/use-pip";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import type { PlanView } from "@/games/aoe4/tools/plan-view";
import { stepAt, type TimerStep } from "@/games/aoe4/aoe4guides/timer-core";
import { cn } from "@/lib/utils";
import { meIndex } from "./live-plan";
import { AGE_STARTS, ageAt, type LiveView } from "./live";
import type { LiveTexts } from "./texts";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

type BuildChoice = { id: string; title: string; steps: TimerStep[] };

/** The best builds of the viewer's civilization, loaded when the overlay opens. */
function useBuilds(civ: string | undefined, active: boolean): BuildChoice[] {
  const [loaded, setLoaded] = useState<{ civ: string; builds: BuildChoice[] } | null>(null);
  useEffect(() => {
    if (!active || !civ) return;
    let stop = false;
    fetch(`/api/aoe4/builds?civ=${encodeURIComponent(civ)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => !stop && j && setLoaded({ civ, builds: j.builds ?? [] }))
      .catch(() => {});
    return () => {
      stop = true;
    };
  }, [civ, active]);
  return loaded && loaded.civ === civ ? loaded.builds : [];
}

const COMPACT = { width: 300, height: 190 };
const FULL = { width: 360, height: 560 };

function OverlayView({ view, plan, elapsed, t, onClose, onResize, builds }: { view: LiveView | null; plan: PlanView | null; elapsed: number; t: LiveTexts; onClose: () => void; onResize: (full: boolean) => void; builds: BuildChoice[] }) {
  const [buildId, setBuildId] = useState("");
  const build = builds.find((b) => b.id === buildId);
  const bi = build ? stepAt(build.steps, elapsed, 0) : 0;
  const [pinned, setPinned] = useState<number | null>(null);
  const [compact, setCompact] = useState(true);
  const game = view?.game;
  const ongoing = view?.status === "ongoing";
  const me = view ? (meIndex(view) ?? 0) : 0;
  const ages = plan?.ages ?? [];
  const auto = ageAt(elapsed, ages.length);
  const index = pinned ?? auto;
  const age = ages[index];
  const cell = age?.cells[me] ?? age?.cells[0];
  const opponents = view?.opponents.flat() ?? [];
  const toggle = () => {
    onResize(compact);
    setCompact(!compact);
  };
  if (compact) {
    const nextAge = ages[auto + 1];
    const nextCell = nextAge?.cells[me] ?? nextAge?.cells[0];
    const left = Math.max(0, (AGE_STARTS[auto + 1] ?? 0) - elapsed);
    return (
      <div className="min-h-screen space-y-1.5 bg-background p-2 text-foreground">
        <header className="flex items-center justify-between gap-2">
          <span className="font-pixel text-2xl tabular-nums">{game && ongoing ? clock(Math.max(0, elapsed)) : "–:––"}</span>
          <span className="flex gap-1">
            <button type="button" onClick={toggle} className="rounded border border-border px-2 py-1 text-xs hover:bg-muted">{t.expand}</button>
            <button type="button" onClick={onClose} className="rounded border border-border px-2 py-1 text-xs hover:bg-muted" aria-label={t.closeOverlay}>✕</button>
          </span>
        </header>
        {builds.length > 0 && (
          <select value={buildId} onChange={(e) => setBuildId(e.target.value)} aria-label={t.byAge} className="h-7 w-full rounded border border-border bg-card px-1 text-xs">
            <option value="">{t.byAge}</option>
            {builds.map((b) => (
              <option key={b.id} value={b.id}>{b.title}</option>
            ))}
          </select>
        )}
        {build ? (
          <>
            <p className="line-clamp-3 text-sm">
              <b className="font-pixel text-xs uppercase text-info-text">{t.nowDo} · {t.stepOf} {bi + 1}/{build.steps.length} </b>
              {build.steps[bi].text}
            </p>
            {build.steps[bi + 1] && (
              <p className="line-clamp-2 border-t border-border pt-1.5 text-xs text-muted-foreground">
                <b className="font-pixel uppercase">{t.nextUp}{build.steps[bi + 1].at !== null ? ` · ${t.nextIn} ${clock(Math.max(0, build.steps[bi + 1].at! - elapsed))}` : ""} </b>
                {build.steps[bi + 1].text}
              </p>
            )}
          </>
        ) : cell ? (
          <p className="line-clamp-3 text-sm">
            <b className="font-pixel text-xs uppercase text-info-text">{age?.label} · {t.nowDo} </b>
            {cell.text}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">{game ? t.noPlan : t.waitingShort}</p>
        )}
        {!build && nextAge && nextCell && (
          <p className="line-clamp-2 border-t border-border pt-1.5 text-xs text-muted-foreground">
            <b className="font-pixel uppercase">{nextAge.label} · {t.nextIn} {ongoing ? clock(left) : ""} </b>
            {nextCell.text}
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="min-h-screen space-y-3 bg-background p-3 text-foreground">
      <header className="flex items-baseline justify-between gap-2">
        <span className="font-pixel text-3xl tabular-nums">{game && ongoing ? clock(Math.max(0, elapsed)) : "–:––"}</span>
        <span className="min-w-0 truncate text-sm text-muted-foreground">{game ? game.map : t.waitingShort}</span>
        <span className="flex gap-1">
          <button type="button" onClick={toggle} className="rounded border border-border px-2 py-1 text-xs hover:bg-muted">{t.shrink}</button>
          <button type="button" onClick={onClose} className="rounded border border-border px-2 py-1 text-xs hover:bg-muted">{t.closeOverlay}</button>
        </span>
      </header>

      {ages.length > 0 && (
        <div className="flex gap-1" role="group">
          {ages.map((a, i) => (
            <button key={a.label} type="button" aria-pressed={index === i} onClick={() => setPinned(i)} className={cn("flex-1 rounded px-2 py-1.5 text-sm", index === i ? "bg-brand text-on-brand" : "border border-border hover:bg-muted")}>
              {a.label}
            </button>
          ))}
          <button type="button" aria-pressed={pinned === null} onClick={() => setPinned(null)} className={cn("rounded px-2 py-1.5 text-xs", pinned === null ? "bg-info/20 text-info-text" : "border border-border hover:bg-muted")}>{t.ageAuto}</button>
        </div>
      )}

      {cell && (
        <section className="space-y-1.5 rounded-lg border border-info/50 bg-card p-2.5">
          <h3 className="font-pixel text-xs uppercase text-muted-foreground">{t.youDo}</h3>
          <p className="text-sm">{cell.text}</p>
          {cell.units.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {cell.units.map((u) => (
                <li key={u.key} className="flex items-center gap-1 rounded border border-border bg-background/50 py-0.5 pr-1.5 pl-0.5 text-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {u.icon && <img src={u.icon} alt="" width={22} height={22} className="size-5.5 rounded" />}
                  {u.name}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {age && age.together.length > 0 && (
        <section className="space-y-1 text-sm">
          <h3 className="font-pixel text-xs uppercase text-muted-foreground">{t.together}</h3>
          <ul className="space-y-1">{age.together.slice(0, 2).map((l) => <li key={l}>{l}</li>)}</ul>
        </section>
      )}
      {plan && plan.threats.length > 0 && (
        <section className="space-y-1 rounded-lg border border-danger/40 bg-danger/5 p-2.5 text-sm">
          <h3 className="font-pixel text-xs uppercase text-muted-foreground">{t.against}</h3>
          <ul className="space-y-1">{plan.threats.slice(0, 3).map((l) => <li key={l}>{l}</li>)}</ul>
        </section>
      )}
      {view && !plan && ongoing && <p className="text-xs text-muted-foreground">{t.noPlan}</p>}

      {opponents.length > 0 && (
        <section className="space-y-1.5">
          <h3 className="font-pixel text-xs uppercase text-muted-foreground">{t.opponents}</h3>
          <ul className="space-y-1">
            {opponents.map((p) => (
              <li key={p.profileId} className="flex items-center gap-2 text-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={flagSrc(p.civilization)} alt="" width={104} height={56} className="h-5 w-auto border border-border" />
                <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                <span className="text-xs text-muted-foreground">{civLabel(p.civilization)}</span>
                <span className="tabular-nums text-xs">{p.rating ?? "–"}</span>
                <span className="w-9 text-right tabular-nums text-xs text-muted-foreground">{p.winRate != null ? `${p.winRate} %` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/**
 * "Open the overlay": a small always-on-top window (Document Picture-in-Picture, Chrome and Edge) that
 * shows the game clock, the plan for the age being played and the opponents. It reads nothing from the
 * game: the clock comes from the game's start time in aoe4world.
 */
export function LiveOverlay({ view, plan, elapsed, t }: { view: LiveView | null; plan: PlanView | null; elapsed: number; t: LiveTexts }) {
  const { win, open, close, unsupported } = usePip(COMPACT);
  const mine = view?.allies.find((p) => p.profileId === view.viewer) ?? view?.allies[0];
  const builds = useBuilds(mine?.civilization, !!win);
  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={win ? close : open}
        className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
      >
        <PictureInPicture2 className="size-4" />
        {win ? t.closeOverlay : t.openOverlay}
      </button>
      <p className="max-w-md text-xs text-muted-foreground">{unsupported ? t.overlayUnsupported : t.overlayHelp}</p>
      {win && createPortal(<OverlayView view={view} plan={plan} elapsed={elapsed} t={t} onClose={close} builds={builds} onResize={(full) => win.resizeTo(full ? FULL.width : COMPACT.width, full ? FULL.height : COMPACT.height)} />, win.document.body)}
    </div>
  );
}
