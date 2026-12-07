"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { Frame } from "@/games/aoe4/tools/combat";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { pick } from "@/i18n/format";

export type ReplayArmy = {
  name: string;
  civ: string;
  icon: string;
  count: number;
  hitpoints: number;
  ranged: boolean;
};

type Props = {
  frames: Frame[];
  duration: number;
  approach: number;
  firstStrike: "a" | "b" | null;
  winner: "a" | "b" | "draw";
  a: ReplayArmy;
  b: ReplayArmy;
  /** Play at once (the "Lancer le combat" button was pressed); otherwise the fight waits for Play. */
  autoStart?: boolean;
};

const MAX_ICONS = 40;
const SPEEDS = [1, 2, 4];

function frameAt(frames: Frame[], t: number): Frame {
  let lo = 0;
  let hi = frames.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (frames[mid].t <= t) lo = mid;
    else hi = mid - 1;
  }
  return frames[lo];
}

function Army({ army, alive, hp, side, shooting, hit, offset }: {
  army: ReplayArmy;
  alive: number;
  hp: number;
  side: "a" | "b";
  shooting: boolean;
  hit: boolean;
  offset: number;
}) {
  const t = useTranslations("Aoe4FightReplay");
  const per = Math.max(1, Math.ceil(army.count / MAX_ICONS));
  const icons = Math.ceil(army.count / per);
  const dead = (army.count - alive) / per;
  const total = army.count * army.hitpoints;
  const accent = side === "a" ? "bg-brand" : "bg-info";
  return (
    <div className={cn("flex min-w-0 flex-1 flex-col gap-3", side === "b" && "items-end text-right")}>
      <div className="w-full space-y-1.5">
        <div className={cn("flex items-baseline gap-2", side === "b" && "flex-row-reverse")}>
          <span className="text-3xl font-semibold tabular-nums">{alive}</span>
          <span className="truncate text-sm text-muted-foreground">
            / {army.count} {army.name}
          </span>
        </div>
        <div className={cn("h-2.5 w-full overflow-hidden bg-muted", side === "b" && "rotate-180")}>
          <div className={cn("h-full transition-[width] duration-150 ease-linear", accent)} style={{ width: `${(hp / total) * 100}%` }} />
        </div>
        <p className="text-xs text-muted-foreground">{army.civ}</p>
      </div>
      <div
        className="grid w-full grid-cols-5 gap-1 transition-transform duration-150 ease-linear sm:grid-cols-8"
        style={{ direction: side === "a" ? "rtl" : "ltr", transform: `translateX(${side === "a" ? offset : -offset}px)` }}
      >
        {Array.from({ length: icons }, (_, i) => {
          const isDead = i < Math.floor(dead);
          const isFront = i === Math.floor(dead) && alive > 0;
          return (
            <span
              key={i}
              className={cn(
                "relative aspect-square overflow-hidden border transition-[opacity,filter,transform] duration-300",
                side === "a" ? "border-brand/50 bg-brand/25" : "border-info/50 bg-info/25",
                isDead && "scale-90 border-transparent opacity-20 grayscale",
                isFront && hit && "fight-hit border-danger",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={army.icon} alt="" width={48} height={48} className="size-full object-contain" loading="lazy" />
              {isFront && shooting && (
                <span
                  className={cn("fight-shot absolute top-1/2 size-1.5 rounded-full", accent, side === "a" ? "right-0" : "left-0")}
                  style={{ "--shot": side === "a" ? "60px" : "-60px" } as React.CSSProperties}
                />
              )}
            </span>
          );
        })}
      </div>
      {per > 1 && <p className="text-xs text-muted-foreground">{t("1Icon")}{" "}{per} {t("units")}</p>}
    </div>
  );
}

export function FightReplay({ frames, duration, approach, firstStrike, winner, a, b, autoStart = false }: Props) {
  const tx = useTranslations("Aoe4FightReplay");
  const lang = useLocale();
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(autoStart);
  const [speed, setSpeed] = useState(1);
  const last = useRef<number | null>(null);
  const end = Math.max(duration, frames[frames.length - 1]?.t ?? 0);

  useEffect(() => {
    if (!playing) {
      last.current = null;
      return;
    }
    let raf = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = (now: number) => {
      if (reduced) {
        // No animation: show the end of the fight.
        setT(end);
        setPlaying(false);
        return;
      }
      if (last.current !== null) {
        const dt = ((now - last.current) / 1000) * speed;
        setT((x) => {
          const next = Math.min(end, x + dt);
          if (next >= end) setPlaying(false);
          return next;
        });
      }
      last.current = now;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, end]);

  // Stopped for good when the tab is hidden or the page is left (a page kept in the background must not come back
  // playing): Play starts it again.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      setPlaying(false);
    };
  }, []);

  const f = frameAt(frames, t);
  const started = { a: firstStrike !== "b" || t >= approach, b: firstStrike !== "a" || t >= approach };
  // Hits and shots only move while the fight plays: paused, everything stands still.
  const fighting = playing && t < end && f.a > 0 && f.b > 0;
  // The side that walks in closes the gap during the approach.
  const walk = approach > 0 ? Math.min(1, t / approach) : 1;
  const gap = 48;
  const offA = firstStrike === "b" ? walk * gap : 0;
  const offB = firstStrike === "a" ? walk * gap : 0;
  const done = t >= end;
  const winnerName = winner === "a" ? a.name : winner === "b" ? b.name : null;

  return (
    <div className="space-y-4">
      <style>{`
        @keyframes fight-hit { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-2px) } 75% { transform: translateX(2px) } }
        .fight-hit { animation: fight-hit 180ms linear infinite; box-shadow: inset 0 0 0 2px var(--color-danger); }
        @keyframes fight-shot { from { opacity: 1; transform: translateX(0) } to { opacity: 0; transform: translateX(var(--shot, 60px)) } }
        .fight-shot { animation: fight-shot 400ms ease-in infinite; }
        @media (prefers-reduced-motion: reduce) { .fight-hit, .fight-shot { animation: none } }
      `}</style>
      <div className="flex items-start gap-4 sm:gap-8">
        <Army army={a} alive={f.a} hp={f.hpA} side="a" shooting={fighting && a.ranged && started.a} hit={fighting && started.b} offset={offA} />
        <div className="flex w-16 shrink-0 flex-col items-center gap-1 pt-1">
          <span className="text-2xl font-semibold tabular-nums">{t.toFixed(1).replace(".", ",")}</span>
          <span className="text-xs text-muted-foreground">{tx("seconds")}</span>
        </div>
        <Army army={b} alive={f.b} hp={f.hpB} side="b" shooting={fighting && b.ranged && started.b} hit={fighting && started.a} offset={offB} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (done) setT(0);
            setPlaying((p) => !p || done);
          }}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-2 border",
            !playing && t === 0 ? "border-brand bg-brand px-4 text-sm font-medium text-on-brand btn-press" : "w-10 border-border hover:bg-muted",
          )}
          aria-label={playing ? "Pause" : t === 0 ? "Lancer" : "Lecture"}
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          {!playing && t === 0 && "Lancer"}
        </button>
        <button
          type="button"
          onClick={() => {
            setT(0);
            setPlaying(true);
          }}
          className="inline-flex size-10 items-center justify-center border border-border hover:bg-muted"
          aria-label={tx("replay")}
        >
          <RotateCcw className="size-4" />
        </button>
        <input
          type="range"
          min={0}
          max={end}
          step={0.25}
          value={t}
          onChange={(e) => {
            setPlaying(false);
            setT(Number(e.target.value));
          }}
          aria-label={tx("fightMoment")}
          className="h-10 min-w-32 flex-1 accent-brand"
        />
        <div className="flex border border-border" role="group" aria-label={tx("speed")}>
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              aria-pressed={speed === s}
              className={cn("h-10 px-3 text-sm tabular-nums", speed === s ? "bg-foreground text-background" : "hover:bg-muted")}
            >
              ×{s}
            </button>
          ))}
        </div>
      </div>
      <p className={cn("min-h-6 text-lg font-semibold transition-opacity", done ? "opacity-100" : "opacity-0")} aria-live="polite">
        {done ? (winnerName ? `${winnerName} ${pick(lang, "gagne", "wins")}` : pick(lang, "Aucun vainqueur", "No winner")) : ""}
      </p>
    </div>
  );
}
