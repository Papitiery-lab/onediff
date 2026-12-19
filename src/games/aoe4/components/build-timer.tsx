"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Focus, PictureInPicture2, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { stepAt, type TimerStep } from "@/games/aoe4/aoe4guides/timer-core";
import { usePip } from "@/games/aoe4/components/use-pip";
import { cn } from "@/lib/utils";

const SPEEDS = [1, 1.5, 2];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const COLORS = { food: "bg-res-food", wood: "bg-res-wood", gold: "bg-res-gold", stone: "bg-res-stone" } as const;

type Api = {
  steps: TimerStep[];
  index: number;
  elapsed: number;
  running: boolean;
  speed: number;
  voice: boolean;
  toggle: () => void;
  reset: () => void;
  go: (d: number) => void;
  setSpeed: (s: number) => void;
  setVoice: (v: boolean) => void;
};

function useBuildTimer(steps: TimerStep[]): Api {
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [voice, setVoice] = useState(true);
  const base = useRef({ at: 0, from: 0 });
  const indexRef = useRef(0);
  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  const say = useCallback(
    (i: number) => {
      if (!voice || typeof speechSynthesis === "undefined" || !steps[i]) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(steps[i].text);
      u.lang = "en-US";
      u.rate = 1.05;
      speechSynthesis.speak(u);
    },
    [voice, steps],
  );

  useEffect(() => {
    if (!running) return;
    base.current = { at: performance.now(), from: elapsed };
    const id = setInterval(() => {
      const t = base.current.from + ((performance.now() - base.current.at) / 1000) * speed;
      setElapsed(t);
      const next = stepAt(steps, t, indexRef.current);
      if (next !== indexRef.current) {
        setIndex(next);
        say(next);
      }
    }, 200);
    return () => clearInterval(id);
    // elapsed is read once when the clock (re)starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, speed, steps, say]);

  useEffect(
    () => () => {
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    },
    [],
  );

  return {
    steps,
    index,
    elapsed,
    running,
    speed,
    voice,
    toggle: () => {
      setRunning((r) => !r);
      if (!running) say(indexRef.current);
    },
    reset: () => {
      setRunning(false);
      setElapsed(0);
      setIndex(0);
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    },
    go: (d) => {
      const i = Math.max(0, Math.min(steps.length - 1, indexRef.current + d));
      setIndex(i);
      say(i);
      const at = steps[i]?.at;
      // Jumping to a timed step moves the clock there, so the timer stays in step with what is shown.
      if (at !== null && at !== undefined) {
        setElapsed(at);
        base.current = { at: performance.now(), from: at };
      }
    },
    setSpeed: (s) => {
      base.current = { at: performance.now(), from: elapsed };
      setSpeed(s);
    },
    setVoice: (v) => {
      setVoice(v);
      if (!v && typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    },
  };
}

function Pills({ s, label }: { s: TimerStep; label: Record<keyof typeof COLORS, string> }) {
  const items = (["food", "wood", "gold", "stone"] as const).filter((k) => s[k] && s[k] !== "0");
  if (!items.length) return null;
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm tabular-nums">
      {items.map((k) => (
        <li key={k} className="inline-flex items-center gap-1" title={label[k]}>
          <span aria-hidden className={cn("inline-block size-2.5", COLORS[k])} />
          <span className="sr-only">{label[k]} </span>
          {s[k]}
        </li>
      ))}
    </ul>
  );
}

function Body({ api, compact, extra }: { api: Api; compact?: boolean; extra?: React.ReactNode }) {
  const t = useTranslations("Aoe4BuildTimer");
  const { steps, index, elapsed, running } = api;
  const cur = steps[index];
  const next = steps[index + 1];
  const label = { food: t("food"), wood: t("wood"), gold: t("gold"), stone: t("stone") };
  const countdown = next?.at != null ? Math.max(0, Math.ceil(next.at - elapsed)) : null;
  const btn = "inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-muted";
  return (
    <div className={cn("space-y-3", compact && "min-h-screen bg-background p-3 text-foreground")}>
      <div className="flex items-baseline justify-between gap-3">
        <span className={cn("font-pixel tabular-nums", compact ? "text-3xl" : "text-4xl")}>{clock(elapsed)}</span>
        <span className="text-sm text-muted-foreground tabular-nums">
          {t("step", { n: index + 1, total: steps.length })}
        </span>
      </div>
      {cur && (
        <section className="space-y-2 rounded-xl border border-brand/50 bg-card p-3" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel text-xs uppercase text-brand-text">{t("now")}{cur.at != null ? ` · ${clock(cur.at)}` : ""}</span>
            <Pills s={cur} label={label} />
          </div>
          <p lang="en" className={cn("leading-snug", cur.text.length > 140 ? "text-base" : compact ? "text-lg" : "text-xl")}>{cur.text}</p>
        </section>
      )}
      {next && (
        <p lang="en" className="rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground">
          <span className="font-pixel text-xs uppercase">{t("next")}{countdown !== null && running ? ` · ${t("in", { s: countdown })}` : ""}</span>
          <span className="line-clamp-3">{next.text}</span>
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={api.toggle} className={cn(btn, "bg-brand text-on-brand hover:bg-brand")}>
          {running ? <Pause className="size-4" /> : <Play className="size-4" />}
          {running ? t("pause") : elapsed > 0 ? t("resume") : t("start")}
        </button>
        <button type="button" aria-label={t("previous")} onClick={() => api.go(-1)} className={btn}><ChevronLeft className="size-4" /></button>
        <button type="button" aria-label={t("nextStep")} onClick={() => api.go(1)} className={btn}><ChevronRight className="size-4" /></button>
        <button type="button" aria-label={t("reset")} onClick={api.reset} className={btn}><RotateCcw className="size-4" /></button>
        <button type="button" aria-pressed={api.voice} aria-label={api.voice ? t("voiceOff") : t("voiceOn")} onClick={() => api.setVoice(!api.voice)} className={btn}>
          {api.voice ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">{t("gameSpeed")}</span>
        <div className="flex overflow-hidden rounded-md border border-border" role="group" aria-label={t("gameSpeed")}>
          {SPEEDS.map((s) => (
            <button key={s} type="button" aria-pressed={api.speed === s} onClick={() => api.setSpeed(s)} className={cn("h-9 px-3", api.speed === s ? "bg-brand text-on-brand" : "hover:bg-muted")}>{s}×</button>
          ))}
        </div>
      </div>
      {extra}
    </div>
  );
}

/**
 * Build order timer: the steps come in order with a clock you start with the game, voice for each step and a small
 * always-on-top window to keep it in view while playing. Nothing is read from the game.
 */
export function BuildTimer({ steps }: { steps: TimerStep[] }) {
  const t = useTranslations("Aoe4BuildTimer");
  const api = useBuildTimer(steps);
  const { win, open, close, unsupported } = usePip({ width: 380, height: 420 });
  // Focus mode (Martin, 18/12, idea from Jeando): the page fades away, only the clock and the step in progress stay.
  const [focus, setFocus] = useState(false);
  useEffect(() => {
    if (!focus) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setFocus(false);
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [focus]);
  if (!steps.length) return null;
  return (
    <section className="max-w-xl space-y-3 rounded-2xl border border-border bg-card/60 p-4 sm:p-5" aria-label={t("title")}>
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      <p className="text-sm text-muted-foreground">{t("help")}</p>
      <Body
        api={api}
        extra={
          <div className="space-y-1 border-t border-border pt-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={win ? close : open} className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted">
                <PictureInPicture2 className="size-4" />
                {win ? t("closeOverlay") : t("openOverlay")}
              </button>
              <button type="button" onClick={() => setFocus(true)} className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted">
                <Focus className="size-4" />
                {t("focus")}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">{unsupported ? t("overlayUnsupported") : t("overlayHelp")}</p>
          </div>
        }
      />
      {win && createPortal(<Body api={api} compact />, win.document.body)}
      {focus &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label={t("focus")} className="fixed inset-0 z-[100] overflow-y-auto bg-background">
            <div className="mx-auto max-w-2xl p-4 sm:p-8">
              <div className="mb-3 flex justify-end">
                <button type="button" onClick={() => setFocus(false)} className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-muted">
                  <X className="size-4" /> {t("focusClose")}
                </button>
              </div>
              <Body api={api} />
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
