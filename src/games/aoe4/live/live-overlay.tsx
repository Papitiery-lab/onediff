"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PictureInPicture2 } from "lucide-react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import type { PlanView } from "@/games/aoe4/tools/plan-view";
import { cn } from "@/lib/utils";
import { meIndex } from "./live-plan";
import { ageAt, type LiveView } from "./live";
import type { LiveTexts } from "./texts";

type PipWindow = Window & typeof globalThis;
type PipApi = { requestWindow: (o?: { width?: number; height?: number }) => Promise<PipWindow> };

const pipApi = (): PipApi | undefined => (window as unknown as { documentPictureInPicture?: PipApi }).documentPictureInPicture;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Copies the page's styles (and its theme classes) into the small window, which starts empty. */
function copyStyles(from: Document, to: Document) {
  to.documentElement.className = from.documentElement.className;
  for (const a of Array.from(from.documentElement.attributes)) if (a.name.startsWith("data-") || a.name === "style") to.documentElement.setAttribute(a.name, a.value);
  for (const sheet of Array.from(from.styleSheets)) {
    try {
      const style = to.createElement("style");
      style.textContent = Array.from(sheet.cssRules).map((r) => r.cssText).join("\n");
      to.head.appendChild(style);
    } catch {
      if (sheet.href) {
        const link = to.createElement("link");
        link.rel = "stylesheet";
        link.href = sheet.href;
        to.head.appendChild(link);
      }
    }
  }
}

function OverlayView({ view, plan, elapsed, t, onClose }: { view: LiveView | null; plan: PlanView | null; elapsed: number; t: LiveTexts; onClose: () => void }) {
  const [pinned, setPinned] = useState<number | null>(null);
  const game = view?.game;
  const ongoing = view?.status === "ongoing";
  const me = view ? (meIndex(view) ?? 0) : 0;
  const ages = plan?.ages ?? [];
  const auto = ageAt(elapsed, ages.length);
  const index = pinned ?? auto;
  const age = ages[index];
  const cell = age?.cells[me] ?? age?.cells[0];
  const opponents = view?.opponents.flat() ?? [];
  return (
    <div className="min-h-screen space-y-3 bg-background p-3 text-foreground">
      <header className="flex items-baseline justify-between gap-2">
        <span className="font-pixel text-3xl tabular-nums">{game && ongoing ? clock(Math.max(0, elapsed)) : "–:––"}</span>
        <span className="min-w-0 truncate text-sm text-muted-foreground">{game ? game.map : t.waitingShort}</span>
        <button type="button" onClick={onClose} className="rounded border border-border px-2 py-1 text-xs hover:bg-muted">{t.closeOverlay}</button>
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
  const [win, setWin] = useState<PipWindow | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const closing = useRef(false);

  const open = async () => {
    const api = pipApi();
    if (!api) {
      setUnsupported(true);
      return;
    }
    try {
      const w = await api.requestWindow({ width: 360, height: 560 });
      copyStyles(document, w.document);
      w.document.body.style.margin = "0";
      w.addEventListener("pagehide", () => {
        if (!closing.current) setWin(null);
      });
      setWin(w);
    } catch {
      setUnsupported(true);
    }
  };
  const close = () => {
    closing.current = true;
    win?.close();
    setWin(null);
    closing.current = false;
  };
  useEffect(() => () => win?.close(), [win]);

  const portal = useMemo(() => (win ? createPortal(<OverlayView view={view} plan={plan} elapsed={elapsed} t={t} onClose={close} />, win.document.body) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [win, view, plan, elapsed, t]);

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
      {portal}
    </div>
  );
}
