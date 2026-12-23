"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, Minus, Pause, Play, Plus, RotateCcw, Swords, Trash2, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { battle, MAX_UNITS_PER_ARMY, type BattleResult, type Stance } from "@/games/aoe4/tools/army-battle";
import { toolName } from "@/games/aoe4/tools/unit-name";
import { timeToKill } from "@/games/aoe4/tools/combat";
import { raidValue } from "@/games/aoe4/tools/raid";
import { closestUnit, unitsFor } from "@/games/aoe4/tools/unit-pick";
import type { ToolUnit } from "@/games/aoe4/tools/units";
import { cn } from "@/lib/utils";

export type SimCiv = { code: string; label: string };
type Row = { baseId: string; count: number; key: number };
type Army = { civ: string; age: number; stance: Stance; forge: number; rows: Row[] };

type Props = {
  /** The units of the two starting civs; others come from /api/aoe4/unites-simulateur when a civ is picked. */
  units: ToolUnit[];
  civs: SimCiv[];
  ageLabels: string[];
  initial: { a: Army; b: Army; distance: number };
};
export type SimInitial = Props["initial"];

const STANCES: Stance[] = ["attackMove", "kite", "charge"];
const COLORS = { a: "#3b82f6", b: "#ef4444" };
let nextKey = 100;

function remap(army: Army, units: ToolUnit[], civ: string, age: number): Army {
  const options = unitsFor(units, civ, age);
  const rows: Row[] = [];
  for (const r of army.rows) {
    const old = units.find((u) => u.baseId === r.baseId);
    const unit = options.find((u) => u.baseId === r.baseId) ?? closestUnit(options, old);
    if (unit && !rows.some((x) => x.baseId === unit.baseId)) rows.push({ ...r, baseId: unit.baseId });
  }
  return { ...army, civ, age, rows };
}

function ArmyPanel({ side, army, onChange, units, load, civs, ageLabels }: {
  side: "a" | "b";
  army: Army;
  onChange: (a: Army) => void;
  units: ToolUnit[];
  /** Makes sure the units of a civ are loaded and returns the whole pool. */
  load: (civ: string) => Promise<ToolUnit[]>;
  civs: SimCiv[];
  ageLabels: string[];
}) {
  const t = useTranslations("Aoe4ArmySim");
  const lang = useLocale();
  const options = useMemo(() => unitsFor(units, army.civ, army.age), [units, army.civ, army.age]);
  const total = army.rows.reduce((n, r) => n + r.count, 0);
  const setRow = (key: number, patch: Partial<Row>) => onChange({ ...army, rows: army.rows.map((r) => (r.key === key ? { ...r, ...patch } : r)) });
  const field = "h-10 min-w-0 rounded-md border border-border bg-card px-2 text-base sm:text-sm";
  const seg = (on: boolean) => cn("h-9 flex-1 px-2 text-sm transition-colors", on ? "bg-brand text-on-brand" : "bg-card hover:bg-muted");
  return (
    <section className={cn("space-y-3 rounded-xl border border-border border-t-4 bg-card/60 p-4", side === "a" ? "border-t-brand" : "border-t-info")}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-pixel text-sm uppercase">{side === "a" ? t("armyA") : t("armyB")}</h2>
        <span className={cn("text-sm tabular-nums", total > MAX_UNITS_PER_ARMY ? "text-danger" : "text-muted-foreground")}>{t("unitsCount", { n: total })}</span>
      </div>
      <label className="block space-y-1 text-sm">
        <span className="text-muted-foreground">{t("civilization")}</span>
        <select value={army.civ} onChange={async (e) => {
            const civ = e.target.value;
            onChange(remap(army, await load(civ), civ, army.age));
          }} className={cn(field, "w-full")}>
          {civs.map((c) => (
            <option key={c.code} value={c.code}>{c.label}</option>
          ))}
        </select>
      </label>
      <div className="space-y-1 text-sm">
        <span className="text-muted-foreground">{t("age")}</span>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4" role="group" aria-label={t("age")}>
          {/* Two by two on a phone: the age names are never cut (audit 23/12). */}
          {[1, 2, 3, 4].map((a) => (
            <button key={a} type="button" aria-pressed={army.age === a} onClick={() => onChange(remap(army, units, army.civ, a))} className={cn(seg(army.age === a), "h-auto min-h-11 py-1.5 leading-tight")}>{ageLabels[a - 1]}</button>
          ))}
        </div>
      </div>
      <div className="space-y-1 text-sm">
        <span className="text-muted-foreground">{t("stance")}</span>
        <div className="flex divide-x divide-border overflow-hidden rounded-md border border-border" role="group" aria-label={t("stance")}>
          {STANCES.map((s) => (
            <button key={s} type="button" aria-pressed={army.stance === s} onClick={() => onChange({ ...army, stance: s })} className={seg(army.stance === s)}>{t(`stance_${s}`)}</button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{t(`stanceHelp_${army.stance}`)}</p>
      </div>
      <div className="flex items-end gap-2 text-sm">
        <label className="flex-1 space-y-1">
          <span className="text-muted-foreground">{t("blacksmith")}</span>
          <select value={army.forge} onChange={(e) => onChange({ ...army, forge: Number(e.target.value) })} className={cn(field, "w-full")}>
            {[0, 1, 2, 3].map((f) => (
              <option key={f} value={f}>{f === 0 ? t("none") : t("level", { n: f })}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => onChange({ ...army, forge: 3 })} className="h-10 rounded-md border border-border px-3 hover:bg-muted">{t("max")}</button>
      </div>
      <ul className="space-y-2">
        {army.rows.map((r) => {
          const unit = options.find((u) => u.baseId === r.baseId);
          return (
            <li key={r.key} className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-background/40 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {unit && <img src={unit.icon} alt="" width={32} height={32} className="size-8 object-contain" loading="lazy" />}
              <select
                value={r.baseId}
                aria-label={t("unit")}
                onChange={(e) => setRow(r.key, { baseId: e.target.value })}
                className={cn(field, "min-w-0 flex-1 basis-[calc(100%-2.75rem)]")}
              >
                {options.map((u) => (
                  <option key={u.baseId} value={u.baseId}>{toolName(u, lang)}</option>
                ))}
              </select>
              <div className="flex items-center">
                <button type="button" aria-label={t("less")} onClick={() => setRow(r.key, { count: Math.max(1, r.count - 1) })} className="grid size-10 place-items-center rounded-l-md border border-border hover:bg-muted"><Minus className="size-4" /></button>
                <input
                  type="number"
                  min={1}
                  max={MAX_UNITS_PER_ARMY}
                  value={r.count}
                  aria-label={t("count")}
                  onChange={(e) => setRow(r.key, { count: Math.max(1, Math.min(MAX_UNITS_PER_ARMY, Number(e.target.value) || 1)) })}
                  className="h-10 w-14 border-y border-border bg-card text-center text-base tabular-nums sm:text-sm"
                />
                <button type="button" aria-label={t("more")} onClick={() => setRow(r.key, { count: Math.min(MAX_UNITS_PER_ARMY, r.count + 1) })} className="grid size-10 place-items-center rounded-r-md border border-border hover:bg-muted"><Plus className="size-4" /></button>
              </div>
              <button type="button" aria-label={t("remove")} onClick={() => onChange({ ...army, rows: army.rows.filter((x) => x.key !== r.key) })} className="grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-danger"><X className="size-4" /></button>
              {unit && (
                <p className="w-full text-xs text-muted-foreground tabular-nums">
                  {t("unitStats", { hp: unit.hitpoints, melee: unit.armor.melee, ranged: unit.armor.ranged, cost: unit.costs.total })}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        disabled={options.length === 0}
        onClick={() => {
          const free = options.find((u) => !army.rows.some((r) => r.baseId === u.baseId)) ?? options[0];
          if (free) onChange({ ...army, rows: [...army.rows, { baseId: free.baseId, count: 10, key: nextKey++ }] });
        }}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-dashed border-border text-sm text-muted-foreground hover:bg-muted"
      >
        <Plus className="size-4" /> {t("addUnit")}
      </button>
    </section>
  );
}

type Runtime = { groups: { a: ToolUnit[]; b: ToolUnit[] }; result: BattleResult; distance: number };

function Battlefield({ run, onBack }: { run: Runtime; onBack: () => void }) {
  const t = useTranslations("Aoe4ArmySim");
  const lang = useLocale();
  const { result } = run;
  const canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [shown, setShown] = useState({ t: 0, a: 0, b: 0 });
  const end = result.frames[result.frames.length - 1].t;
  const icons = useRef(new Map<string, HTMLImageElement>());

  const bounds = useMemo(() => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let f = 0; f < result.frames.length; f += 2) {
      const u = result.frames[f].u;
      for (let i = 0; i < u.length; i += 3) {
        x0 = Math.min(x0, u[i]); x1 = Math.max(x1, u[i]);
        y0 = Math.min(y0, u[i + 1]); y1 = Math.max(y1, u[i + 1]);
      }
    }
    return { x0: x0 - 2, x1: x1 + 2, y0: y0 - 2, y1: y1 + 2 };
  }, [result]);

  const draw = useCallback((time: number) => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const frames = result.frames;
    let lo = 0;
    let hi = frames.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (frames[mid].t <= time) lo = mid;
      else hi = mid - 1;
    }
    const f0 = frames[lo];
    const f1 = frames[Math.min(lo + 1, frames.length - 1)];
    const k = f1.t > f0.t ? Math.min(1, (time - f0.t) / (f1.t - f0.t)) : 0;
    const scale = Math.min(w / (bounds.x1 - bounds.x0), h / (bounds.y1 - bounds.y0));
    const ox = (w - (bounds.x1 - bounds.x0) * scale) / 2 - bounds.x0 * scale;
    const oy = (h - (bounds.y1 - bounds.y0) * scale) / 2 - bounds.y0 * scale;
    const r = Math.max(4, Math.min(11, scale * 0.42));
    // Ground line at the start of both armies.
    ctx.strokeStyle = "rgba(128,128,128,0.25)";
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(ox, 0);
    ctx.lineTo(ox, h);
    ctx.stroke();
    ctx.setLineDash([]);
    let aliveA = 0;
    let aliveB = 0;
    const pos = (i: number) => {
      const x = f0.u[i * 3] + (f1.u[i * 3] - f0.u[i * 3]) * k;
      const y = f0.u[i * 3 + 1] + (f1.u[i * 3 + 1] - f0.u[i * 3 + 1]) * k;
      return [x * scale + ox, y * scale + oy] as const;
    };
    const info = result.units;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < info.length; i++) {
        const hp = f0.u[i * 3 + 2];
        const dead = hp === 0;
        if (dead !== (pass === 0)) continue;
        const [px, py] = pos(i);
        const color = COLORS[info[i].side];
        if (dead) {
          ctx.globalAlpha = 0.18;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(f0.u[i * 3] * scale + ox, f0.u[i * 3 + 1] * scale + oy, r * 0.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          continue;
        }
        if (info[i].side === "a") aliveA++;
        else aliveB++;
        ctx.fillStyle = color + "55";
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const unit = run.groups[info[i].side][info[i].group];
        const img = unit ? icons.current.get(unit.icon) : undefined;
        if (img?.complete && img.naturalWidth) ctx.drawImage(img, px - r * 0.8, py - r * 0.8, r * 1.6, r * 1.6);
        if (hp < 100) {
          ctx.fillStyle = "rgba(0,0,0,0.5)";
          ctx.fillRect(px - r, py - r - 4, r * 2, 3);
          ctx.fillStyle = hp > 50 ? "#22c55e" : hp > 25 ? "#eab308" : "#ef4444";
          ctx.fillRect(px - r, py - r - 4, (r * 2 * hp) / 100, 3);
        }
      }
    }
    // Shots of the last quarter second.
    ctx.lineWidth = 1;
    for (let q = 0; q < f1.s.length; q += 2) {
      const from = pos(f1.s[q]);
      const to = pos(f1.s[q + 1]);
      ctx.strokeStyle = COLORS[info[f1.s[q]].side];
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(from[0], from[1]);
      ctx.lineTo(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    return [aliveA, aliveB] as const;
  }, [bounds, result, run.groups]);

  useEffect(() => {
    for (const u of [...run.groups.a, ...run.groups.b]) {
      if (u.icon && !icons.current.has(u.icon)) {
        const img = new Image();
        img.src = u.icon;
        icons.current.set(u.icon, img);
      }
    }
  }, [run]);

  useEffect(() => {
    let raf = 0;
    let last: number | null = null;
    let tick = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = (now: number) => {
      if (playing) {
        if (reduced) clock.current = end;
        else if (last !== null) clock.current = Math.min(end, clock.current + ((now - last) / 1000) * speed);
        if (clock.current >= end) setPlaying(false);
      }
      last = now;
      const counts = draw(clock.current);
      if (counts && now - tick > 120) {
        tick = now;
        setShown({ t: clock.current, a: counts[0], b: counts[1] });
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const onHide = () => document.hidden && setPlaying(false);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [playing, speed, end, draw]);

  const names = (side: "a" | "b") => run.groups[side].map((u, i) => `${result.survivors[side][i]}/${countOf(result, side, i)} ${toolName(u, lang)}`);
  const done = shown.t >= end;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-sm font-semibold">
        <span className="text-info-text">{t("armyA")} · {shown.a}</span>
        <span className="tabular-nums text-muted-foreground">{shown.t.toFixed(0)} s</span>
        <span className="text-danger">{shown.b} · {t("armyB")}</span>
      </div>
      <canvas ref={canvas} className="h-72 w-full rounded-lg border border-border bg-muted/30 sm:h-80" role="img" aria-label={t("battlefield")} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onBack} className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-muted"><ArrowLeft className="size-4" />{t("setup")}</button>
        <button
          type="button"
          onClick={() => {
            if (done) clock.current = 0;
            setPlaying((p) => (done ? true : !p));
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-muted"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          {playing ? t("pause") : t("play")}
        </button>
        <div className="flex overflow-hidden rounded-md border border-border" role="group" aria-label={t("speed")}>
          {[1, 2, 4].map((s) => (
            <button key={s} type="button" aria-pressed={speed === s} onClick={() => setSpeed(s)} className={cn("h-10 px-3 text-sm", speed === s ? "bg-brand text-on-brand" : "hover:bg-muted")}>{s}×</button>
          ))}
        </div>
        <button type="button" onClick={() => { clock.current = 0; setPlaying(true); }} className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border px-3 text-sm hover:bg-muted"><RotateCcw className="size-4" />{t("replay")}</button>
      </div>
      <p className="sr-only" aria-live="polite">{done ? t("finished") : ""}</p>
      <div className="grid gap-3 border-t border-border pt-3 text-sm sm:grid-cols-2">
        {(["a", "b"] as const).map((side) => (
          <div key={side} className="space-y-1">
            <p className={side === "a" ? "font-medium text-info-text" : "font-medium text-danger"}>{side === "a" ? t("armyA") : t("armyB")}</p>
            {names(side).map((n) => <p key={n} className="tabular-nums text-muted-foreground">{n}</p>)}
            <p className="tabular-nums">{t("lost", { lost: result.lost[side].toLocaleString(lang === "en" ? "en-US" : "fr-FR"), total: result.total[side].toLocaleString(lang === "en" ? "en-US" : "fr-FR") })}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** One against one, in range: how long each unit of A takes to kill each unit of B, and back (Academix idea, 18/12). */
function TimeToKill({ a, b, forgeA, forgeB }: { a: ToolUnit[]; b: ToolUnit[]; forgeA: number; forgeB: number }) {
  const t = useTranslations("Aoe4ArmySim");
  const lang = useLocale();
  const nf = (n: number) => n.toLocaleString(lang === "en" ? "en-US" : "fr-FR", { maximumFractionDigits: 1 });
  const line = (x: ToolUnit, y: ToolUnit, fx: number, fy: number) => {
    const k = timeToKill(x, y, fx, fy);
    return k ? t("ttk.line", { who: toolName(x, lang), whom: toolName(y, lang), s: nf(k.seconds), hits: k.hits }) : t("ttk.never", { who: toolName(x, lang), whom: toolName(y, lang) });
  };
  const pairs = a.flatMap((x) => b.map((y) => [x, y] as const));
  if (!pairs.length) return null;
  return (
    <details className="group rounded-xl border border-border bg-card/60">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        {t("ttk.title")}
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-2 border-t border-border px-4 py-3 text-sm">
        <ul className="space-y-1.5">
          {pairs.slice(0, 12).map(([x, y]) => (
            <li key={x.id + y.id} className="grid gap-x-4 sm:grid-cols-2">
              <span className="text-info-text">{line(x, y, forgeA, forgeB)}</span>
              <span className="text-danger">{line(y, x, forgeB, forgeA)}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">{t("ttk.note")}</p>
      </div>
    </details>
  );
}

/** « Ce raid vaut-il le coup ? » with the units of army A as the raiders (tools/raid.ts, Academix idea, 18/12). */
function RaidCost({ raiders }: { raiders: ToolUnit[] }) {
  const t = useTranslations("Aoe4ArmySim");
  const lang = useLocale();
  const [killed, setKilled] = useState(4);
  const [idle, setIdle] = useState(6);
  const [idleSeconds, setIdleSeconds] = useState(30);
  const [unitId, setUnitId] = useState("");
  const [lost, setLost] = useState(2);
  const unit = raiders.find((u) => u.id === unitId) ?? raiders[0];
  const r = raidValue({ killed, idleVillagers: idle, idleSeconds, lostValue: unit ? unit.costs.total * lost : 0 });
  const nf = (n: number) => n.toLocaleString(lang === "en" ? "en-US" : "fr-FR");
  const num = "h-10 w-full min-w-0 rounded-md border border-border bg-card px-2 text-base tabular-nums sm:text-sm";
  const field = (label: string, value: number, set: (n: number) => void, max: number) => (
    <label className="space-y-1 text-sm">
      <span className="block text-muted-foreground">{label}</span>
      <input type="number" inputMode="numeric" min={0} max={max} value={value} onChange={(e) => set(Math.max(0, Math.min(max, Number(e.target.value) || 0)))} className={num} />
    </label>
  );
  return (
    <details className="group rounded-xl border border-border bg-card/60">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        {t("raid.title")}
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-3 border-t border-border px-4 py-3">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {field(t("raid.killed"), killed, setKilled, 100)}
          {field(t("raid.idle"), idle, setIdle, 100)}
          {field(t("raid.idleSeconds"), idleSeconds, setIdleSeconds, 600)}
          <label className="space-y-1 text-sm">
            <span className="block text-muted-foreground">{t("raid.unit")}</span>
            <select value={unit?.id ?? ""} onChange={(e) => setUnitId(e.target.value)} className={num}>
              {raiders.map((u) => <option key={u.id} value={u.id}>{toolName(u, lang)}</option>)}
            </select>
          </label>
          {field(t("raid.lost"), lost, setLost, 100)}
        </div>
        <p className={cn("text-base font-semibold", r.verdict === "worth" ? "text-success" : r.verdict === "costly" ? "text-danger" : "")}>
          {t(`raid.${r.verdict}`, { damage: nf(r.damage), cost: nf(r.cost) })}
        </p>
        <p className="text-xs text-muted-foreground">{t("raid.detail", { killed: nf(r.killedValue), idle: nf(r.idleValue), cost: nf(r.cost) })}</p>
        <p className="text-xs text-muted-foreground">{t("raid.note")}</p>
      </div>
    </details>
  );
}

const countOf = (r: BattleResult, side: "a" | "b", group: number) => r.units.filter((u) => u.side === side && u.group === group).length;

export function ArmySimulator({ units: firstUnits, civs, ageLabels, initial }: Props) {
  const t = useTranslations("Aoe4ArmySim");
  const [units, setUnits] = useState(firstUnits);
  const loaded = useRef(new Set([initial.a.civ, initial.b.civ]));
  const load = async (civ: string): Promise<ToolUnit[]> => {
    if (loaded.current.has(civ)) return units;
    try {
      const more = (await (await fetch(`/api/aoe4/unites-simulateur?civ=${civ}`)).json()) as ToolUnit[];
      const have = new Set(units.map((u) => u.id));
      const next = [...units, ...more.filter((u) => !have.has(u.id))];
      loaded.current.add(civ);
      setUnits(next);
      return next;
    } catch {
      return units;
    }
  };
  const lang = useLocale();
  const [a, setA] = useState(initial.a);
  const [b, setB] = useState(initial.b);
  const [distance, setDistance] = useState(initial.distance);
  const [run, setRun] = useState<Runtime | null>(null);
  const [busy, setBusy] = useState(false);

  const resolve = (army: Army) =>
    army.rows
      .map((r) => ({ unit: unitsFor(units, army.civ, army.age).find((u) => u.baseId === r.baseId), count: r.count }))
      .filter((g): g is { unit: ToolUnit; count: number } => !!g.unit);
  const ready = resolve(a).length > 0 && resolve(b).length > 0;

  const start = () => {
    const ga = resolve(a);
    const gb = resolve(b);
    if (!ga.length || !gb.length) return;
    setBusy(true);
    // Let the button repaint before the (synchronous) simulation runs.
    setTimeout(() => {
      const result = battle({ groups: ga, forge: a.forge, stance: a.stance }, { groups: gb, forge: b.forge, stance: b.stance }, { distance });
      setRun({ groups: { a: ga.map((g) => g.unit), b: gb.map((g) => g.unit) }, result, distance });
      setBusy(false);
    }, 20);
  };

  if (run) {
    const w = run.result.winner;
    return (
      <section className="space-y-4 rounded-xl border border-border bg-card/60 p-4 shadow-stack sm:p-5">
        <p className="text-lg font-semibold" aria-live="polite">
          {w === "draw" ? t("draw") : t("winner", { army: w === "a" ? t("armyA") : t("armyB"), s: run.result.duration.toFixed(0) })}
        </p>
        <Battlefield key={run.result.frames.length + String(run.result.duration)} run={run} onBack={() => setRun(null)} />
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr]">
        <ArmyPanel side="a" army={a} onChange={setA} units={units} load={load} civs={civs} ageLabels={ageLabels} />
        <div className="flex flex-col items-stretch justify-center gap-3 lg:w-56">
          <div className="grid size-12 place-items-center self-center rounded-full border border-border bg-card font-pixel text-xs">VS</div>
          <label className="space-y-1 text-sm">
            <span className="flex justify-between text-muted-foreground"><span>{t("distance")}</span><span className="tabular-nums">{t("tiles", { n: distance })}</span></span>
            <input type="range" min={4} max={60} step={2} value={distance} onChange={(e) => setDistance(Number(e.target.value))} className="w-full accent-brand" />
            <span className="block text-xs text-muted-foreground">{t("distanceHelp")}</span>
          </label>
          <button type="button" disabled={!ready || busy} onClick={start} className="inline-flex h-12 items-center justify-center gap-2 bg-brand px-4 text-sm font-medium text-on-brand btn-press disabled:opacity-50">
            <Swords className="size-4" />{busy ? t("computing") : t("startBattle")}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setA(b); setB(a); }} className="h-10 rounded-md border border-border text-sm hover:bg-muted">{t("swap")}</button>
            <button type="button" onClick={() => { setA({ ...a, rows: [] }); setB({ ...b, rows: [] }); }} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-border text-sm hover:bg-muted"><Trash2 className="size-4" />{t("clearAll")}</button>
          </div>
          <p className="text-center text-xs text-muted-foreground">{t("eachArmy")}</p>
        </div>
        <ArmyPanel side="b" army={b} onChange={setB} units={units} load={load} civs={civs} ageLabels={ageLabels} />
      </div>
      {!ready && <p className="text-sm text-muted-foreground">{t("needUnits")}</p>}
      <TimeToKill a={resolve(a).map((g) => g.unit)} b={resolve(b).map((g) => g.unit)} forgeA={a.forge} forgeB={b.forge} />
      {resolve(a).length > 0 && <RaidCost raiders={resolve(a).map((g) => g.unit)} />}
      <p className="text-xs text-muted-foreground" lang={lang}>{t("note")}</p>
    </div>
  );
}
