"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { pick } from "@/i18n/format";

/** img: picture URL from data.aoe4world, when one is known. */
/** count: units of that kind made together (the side-by-side view groups them). */
export type FaceStep = { at: number; type: string; label: string; img?: string; count?: number };
export type FacePlayer = { name: string; civ: string; team: number; steps: FaceStep[]; ages: { feudal: number | null; castle: number | null } };

const FILTERS = [
  { id: "all", fr: "Tout", en: "All", test: () => true },
  { id: "Unit", fr: "Unités", en: "Units", test: (s: FaceStep) => s.type === "Unit" },
  { id: "Building", fr: "Bâtiments", en: "Buildings", test: (s: FaceStep) => s.type === "Building" },
  { id: "Upgrade", fr: "Améliorations", en: "Upgrades", test: (s: FaceStep) => s.type === "Upgrade" },
  { id: "Age", fr: "Âges", en: "Ages", test: (s: FaceStep) => s.type === "Age" },
] as const;

const BUCKET = 30;
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

const ROMAN: Record<string, string> = { "Âge féodal": "II", "Âge des châteaux": "III", "Âge impérial": "IV", "Feudal Age": "II", "Castle Age": "III", "Imperial Age": "IV" };
const KIND = (lang: string): Record<string, string> => ({ Unit: pick(lang, "Unité", "Unit"), Building: pick(lang, "Bâtiment", "Building"), Upgrade: pick(lang, "Technologie", "Technology"), Age: pick(lang, "Âge", "Age") });

/** One step as a picture; the name and time show on hover and for screen readers. */
export function StepTile({ step }: { step: FaceStep }) {
  const lang = useLocale();
  if (step.count && step.count > 1)
    return (
      <span className="relative inline-flex">
        <StepTile step={{ ...step, count: 1, label: `${step.label} ×${step.count}` }} />
        <span aria-hidden className="absolute -right-1 -bottom-1 rounded bg-card px-1 font-mono text-[10px] leading-4 tabular-nums text-foreground ring-1 ring-border">
          ×{step.count}
        </span>
      </span>
    );
  const title = `${step.label} · ${KIND(lang)[step.type] ?? step.type} · ${clock(step.at)}`;
  if (step.type === "Age")
    return (
      <span title={title} className="rounded-lg inline-flex h-9 items-center gap-1 border border-brand bg-brand px-2 font-pixel text-xs text-on-brand">
        {ROMAN[step.label] ?? pick(lang, "Âge", "Age")} <span className="sr-only">{title}</span>
      </span>
    );
  // Game icons are drawn for a dark backdrop; the border tells the kind apart.
  const frame = `bg-[#2a1f17] text-[#f6ecd9] ${step.type === "Upgrade" ? "border-teal" : step.type === "Building" ? "border-mustard" : "border-[#6b5442]"}`;
  return step.img ? (
    // eslint-disable-next-line @next/next/no-img-element -- small remote icons, no optimisation needed
    <img src={step.img} alt={title} title={title} width={36} height={36} loading="lazy" className={`size-9 border-2 ${frame}`} />
  ) : (
    <span title={title} className={`inline-flex h-9 max-w-28 items-center border-2 px-1.5 text-[11px] leading-tight ${frame}`}>
      {step.label}
    </span>
  );
}

/** Every player's build side by side, by 30-second slices, with filters and jumps to key moments. */
export function BuildsFaceToFace({ players }: { players: FacePlayer[] }) {
  const tx = useTranslations("Aoe4BuildsFace");
  const lang = useLocale();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const box = useRef<HTMLDivElement>(null);
  const test = FILTERS.find((f) => f.id === filter)!.test;
  const shown = players.map((p) => p.steps.filter(test));
  const last = Math.max(0, ...shown.flat().map((s) => s.at));
  const buckets = Array.from({ length: Math.floor(last / BUCKET) + 1 }, (_, i) => i * BUCKET).filter((b) =>
    shown.some((steps) => steps.some((s) => s.at >= b && s.at < b + BUCKET)),
  );

  const firstOf = (k: "feudal" | "castle") => {
    const ts = players.map((p) => p.ages[k]).filter((t): t is number => t !== null);
    return ts.length ? Math.min(...ts) : null;
  };
  const jumps = [
    { label: pick(lang, "Féodal", "Feudal"), at: firstOf("feudal") },
    { label: pick(lang, "Château", "Castle"), at: firstOf("castle") },
    { label: "5:00", at: 300 },
    { label: "10:00", at: 600 },
  ].filter((j): j is { label: string; at: number } => j.at !== null);

  function jump(at: number) {
    const target = buckets.find((b) => b + BUCKET > at) ?? buckets[buckets.length - 1];
    const row = box.current?.querySelector<HTMLElement>(`[data-at="${target}"]`);
    if (row && box.current) box.current.scrollTo({ top: row.offsetTop - 40, behavior: "smooth" });
  }

  const chip = (active: boolean) =>
    `h-8 rounded-lg border px-3 text-sm ${active ? "border-info bg-info/15 text-foreground" : "border-border hover:bg-muted"}`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={chip(filter === f.id)}>
            {pick(lang, f.fr, f.en)}
          </button>
        ))}
        <span className="ml-auto flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">{tx("goTo")}</span>
          {jumps.map((j) => (
            <button key={j.label} type="button" onClick={() => jump(j.at)} className={chip(false)}>
              {j.label}
            </button>
          ))}
        </span>
      </div>
      <p className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1"><span className="size-3 border-2 border-[#6b5442] bg-[#2a1f17]" /> {tx("unit")}</span>
        <span className="inline-flex items-center gap-1"><span className="size-3 border-2 border-mustard bg-[#2a1f17]" /> {tx("building")}</span>
        <span className="inline-flex items-center gap-1"><span className="size-3 border-2 border-teal bg-[#2a1f17]" /> {tx("technology")}</span>
        <span>{tx("hoverAnImageForIts")}</span>
      </p>
      <div ref={box} className="relative max-h-[28rem] overflow-auto border border-border">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-card">
            <tr>
              <th className="w-14 border-b border-border px-2 py-2 text-left font-normal text-muted-foreground">{tx("time")}</th>
              {players.map((p) => (
                <th key={p.name} className="border-b border-border px-2 py-2 text-left">
                  <span className="block">{p.name}</span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {p.civ} {tx("team")}{" "}{p.team + 1}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {buckets.map((b) => (
              <tr key={b} data-at={b} className="align-top odd:bg-muted/30">
                <td className="px-2 py-1.5 tabular-nums text-muted-foreground">{clock(b)}</td>
                {shown.map((steps, i) => (
                  <td key={i} className="px-2 py-1.5">
                    <div className="flex flex-wrap gap-1">
                      {steps
                        .filter((s) => s.at >= b && s.at < b + BUCKET)
                        .map((s, k) => (
                          <StepTile key={k} step={s} />
                        ))}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
