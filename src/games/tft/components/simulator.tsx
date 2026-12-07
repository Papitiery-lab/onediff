"use client";
/* eslint-disable @next/next/no-img-element -- Data Dragon icons */

import { Play, RotateCcw, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { simulate, toSimUnit, type SimResult, type SimUnit } from "../sim";
import type { BuilderChampion } from "../team";

const MAX_SIDE = 8;
type Side = "a" | "b";

function Picker({ champions, onPick }: { champions: BuilderChampion[]; onPick: (c: BuilderChampion) => void }) {
  const t = useTranslations("Tft");
  const [q, setQ] = useState("");
  const list = champions.filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="space-y-2">
      <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("simPick")} placeholder={t("simPick")} className="h-9 w-full rounded-md border border-border bg-card px-3 text-base sm:text-sm" />
      <ul className="grid max-h-56 grid-cols-5 gap-1 overflow-y-auto sm:grid-cols-6">
        {list.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onPick(c)} title={c.name} aria-label={t("teamAdd", { name: c.name })} className="block w-full rounded-lg border border-transparent p-0.5 hover:border-brand/60">
              <img src={c.icon} alt="" width={40} height={40} loading="lazy" className="aspect-square w-full rounded-md" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Bar({ unit, hp, side }: { unit: SimUnit; hp: number; side: Side }) {
  const pct = Math.max(0, Math.min(100, (hp / unit.hp) * 100));
  return (
    <li className={cn("flex items-center gap-2 transition-opacity duration-500", hp <= 0 && "opacity-30 grayscale")}>
      <img src={unit.icon} alt="" width={36} height={36} className="size-9 shrink-0 rounded-md" />
      <div className="min-w-0 flex-1">
        <div className="flex justify-between text-xs">
          <span className="truncate">{unit.name}</span>
          <span className="font-mono text-muted-foreground">{Math.round(hp)}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={unit.name}>
          <div className={cn("h-full rounded-full transition-[width] duration-500 ease-linear", side === "a" ? "bg-success" : "bg-danger")} style={{ width: `${pct}%` }} />
        </div>
      </div>
    </li>
  );
}

export function Simulator({ champions, initialA, initialB }: { champions: BuilderChampion[]; initialA: string[]; initialB: string[] }) {
  const t = useTranslations("Tft");
  const find = (ids: string[]) => ids.map((id) => champions.find((c) => c.id === id)).filter((c): c is BuilderChampion => !!c);
  const [teams, setTeams] = useState<Record<Side, BuilderChampion[]>>({ a: find(initialA), b: find(initialB) });
  const [result, setResult] = useState<SimResult | null>(null);
  const [step, setStep] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const units = useMemo(() => ({ a: teams.a.map(toSimUnit), b: teams.b.map(toSimUnit) }), [teams]);
  const all = [...units.a, ...units.b];

  useEffect(() => () => void (timer.current && clearInterval(timer.current)), []);
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  const change = (side: Side, fn: (cur: BuilderChampion[]) => BuilderChampion[]) => {
    stop();
    setResult(null);
    setStep(0);
    setTeams((cur) => ({ ...cur, [side]: fn(cur[side]) }));
  };
  const start = () => {
    stop();
    const r = simulate(units.a, units.b);
    setResult(r);
    setStep(0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setStep(r.frames.length - 1);
      return;
    }
    timer.current = setInterval(() => {
      setStep((s) => {
        if (s >= r.frames.length - 1) {
          stop();
          return s;
        }
        return s + 1;
      });
    }, 220);
  };

  const frame = result?.frames[Math.min(step, result.frames.length - 1)];
  const done = !!result && step >= result.frames.length - 1;
  const hpOf = (i: number) => (frame ? frame.hp[i] : all[i].hp);
  const log = result
    ? result.events
        .filter((e) => !frame || e.t <= frame.t)
        .slice(-14)
        .reverse()
    : [];

  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        {(["a", "b"] as const).map((side) => (
          <section key={side} className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold tracking-tight">{side === "a" ? t("simTeamA") : t("simTeamB")}</h2>
              <div className="flex gap-1">
                <button type="button" onClick={() => change(side === "a" ? "b" : "a", () => teams[side])} className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted">
                  {t("simSwap")}
                </button>
                <button type="button" disabled={teams[side].length === 0} onClick={() => change(side, () => [])} aria-label={t("simClear")} className="rounded-md border border-border p-1.5 hover:bg-muted disabled:opacity-40">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </div>
            <ul className="flex min-h-12 flex-wrap gap-1.5">
              {teams[side].map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => change(side, (cur) => cur.filter((x) => x.id !== c.id))} aria-label={t("teamRemove", { name: c.name })} title={c.name} className="rounded-lg border border-border p-0.5 hover:border-danger/60">
                    <img src={c.icon} alt="" width={44} height={44} className="size-11 rounded-md" />
                  </button>
                </li>
              ))}
            </ul>
            {teams[side].length < MAX_SIDE && <Picker champions={champions} onPick={(c) => change(side, (cur) => (cur.some((x) => x.id === c.id) ? cur : [...cur, c]))} />}
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!units.a.length || !units.b.length}
          onClick={start}
          className="flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-medium text-brand-foreground disabled:opacity-40"
        >
          {result ? <RotateCcw className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          {result ? t("simRestart") : t("simStart")}
        </button>
        {(!units.a.length || !units.b.length) && <p className="text-sm text-muted-foreground">{t("simNeed")}</p>}
      </div>

      {result && (
        <section className="space-y-4" aria-live="polite">
          {done && (
            <p className={cn("rounded-xl border p-3 text-lg font-semibold", result.winner === "a" ? "border-success/50 text-success" : result.winner === "b" ? "border-danger/50 text-danger" : "border-border")}>
              {result.winner === "a" ? t("simWinA") : result.winner === "b" ? t("simWinB") : t("simDraw")}
              {result.winner !== "draw" && <span className="ml-2 text-sm font-normal text-muted-foreground">{t("simSurvivors", { n: result.survivors })} · {t("simTime", { s: result.seconds })}</span>}
            </p>
          )}
          <div className="grid gap-5 md:grid-cols-2">
            <ul className="space-y-2">{units.a.map((u, i) => <Bar key={`a${i}`} unit={u} hp={hpOf(i)} side="a" />)}</ul>
            <ul className="space-y-2">{units.b.map((u, i) => <Bar key={`b${i}`} unit={u} hp={hpOf(units.a.length + i)} side="b" />)}</ul>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">{t("simLog")}</h3>
            <ul className="space-y-0.5 text-sm text-muted-foreground">
              {log.map((e, i) => (
                <li key={`${e.t}-${e.unit}-${e.kind}-${i}`}>
                  <span className="mr-2 font-mono text-xs">{t("simTime", { s: e.t })}</span>
                  {e.kind === "cast" ? t("simCast", { name: all[e.unit].name, ability: all[e.unit].ability ?? "" }) : t("simDeath", { name: all[e.unit].name })}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
