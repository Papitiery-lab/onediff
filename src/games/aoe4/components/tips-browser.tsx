"use client";

import { useId, useState } from "react";
import { PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import type { TipView } from "@/games/aoe4/tips";

export type TipMode = "age" | "unit" | "vs" | "theme";

export type TipLabels = {
  modes: Record<TipMode, string>;
  ages: Record<string, string>;
  anyAge: string;
  units: Record<string, string>;
  otherUnits: string;
  themes: Record<string, string>;
  otherThemes: string;
  civs: Record<string, string>;
  anyCiv: string;
  /** "Voir les {n} autres" with {n} replaced. */
  more: string;
  less: string;
  video: string;
  groupedBy: string;
};

type Group = { key: string; label: string; flag?: string; tips: TipView[] };

const SHOWN = 4;

function groupsFor(tips: TipView[], mode: TipMode, labels: TipLabels): Group[] {
  const by = new Map<string, TipView[]>();
  const add = (k: string, t: TipView) => by.set(k, [...(by.get(k) ?? []), t]);
  for (const t of tips) {
    const keys =
      mode === "age"
        ? t.ages.map(String)
        : mode === "unit"
          ? t.units
          : mode === "vs"
            ? t.vs
            : t.themes;
    if (keys.length) for (const k of keys) add(k, t);
    else add("", t);
  }
  const rest = by.get("");
  by.delete("");
  const entries = [...by.entries()];
  // Ages in their order; units, opponents and themes by number of tips.
  if (mode === "age") entries.sort((a, b) => Number(a[0]) - Number(b[0]));
  else entries.sort((a, b) => b[1].length - a[1].length);
  const label = (k: string) =>
    (mode === "age"
      ? labels.ages[k]
      : mode === "unit"
        ? labels.units[k]
        : mode === "vs"
          ? labels.civs[k]
          : labels.themes[k]) ?? k;
  const groups: Group[] = entries.map(([k, list]) => ({
    key: k,
    label: label(k),
    flag: mode === "vs" ? flagSrc(k) : undefined,
    tips: list,
  }));
  if (rest?.length)
    groups.push({
      key: "rest",
      label:
        mode === "age"
          ? labels.anyAge
          : mode === "unit"
            ? labels.otherUnits
            : mode === "vs"
              ? labels.anyCiv
              : labels.otherThemes,
      tips: rest,
    });
  return groups;
}

function TipItem({ tip, video }: { tip: TipView; video: string }) {
  return (
    <li className="flex gap-3 py-3">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-medium leading-snug">{tip.title}</p>
        {tip.body && (
          <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
            {tip.body.replace(/\s→\s/g, "\n→ ")}
          </p>
        )}
      </div>
      <a
        href={tip.link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={video}
        title={video}
        className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <PlayCircle className="size-5" aria-hidden />
      </a>
    </li>
  );
}

function GroupBlock({
  group,
  labels,
  anchor,
}: {
  group: Group;
  labels: TipLabels;
  anchor?: string;
}) {
  const [open, setOpen] = useState(false);
  const hidden = group.tips.length - SHOWN;
  const list = open ? group.tips : group.tips.slice(0, SHOWN);
  return (
    <div
      id={anchor}
      className="scroll-mt-[calc(var(--page-bar-top)+4rem)] space-y-1"
    >
      <h3 className="flex items-center gap-2 text-base">
        {group.flag && (
          // eslint-disable-next-line @next/next/no-img-element -- tiny static flag
          <img
            src={group.flag}
            alt=""
            width={104}
            height={56}
            loading="lazy"
            className="h-4 w-auto rounded-[2px]"
          />
        )}
        {group.label}
        <span className="text-sm font-normal text-muted-foreground tabular-nums">
          ({group.tips.length})
        </span>
      </h3>
      <ul className="divide-y divide-border">
        {list.map((t) => (
          <TipItem key={t.id} tip={t} video={labels.video} />
        ))}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="min-h-11 text-sm font-medium text-brand-text hover:underline"
        >
          {open ? labels.less : labels.more.replace("{n}", String(hidden))}
        </button>
      )}
    </div>
  );
}

/**
 * Tips grouped the way the visitor picks: by age, by unit, by opponent or by theme. Tabs switch
 * the grouping in place; each group shows four tips and opens the rest on the same page.
 */
export function TipsBrowser({
  tips,
  modes,
  labels,
}: {
  tips: TipView[];
  modes: TipMode[];
  labels: TipLabels;
}) {
  const [mode, setMode] = useState<TipMode>(modes[0]);
  const id = useId();
  const groups = groupsFor(tips, mode, labels);
  return (
    <div className="space-y-5">
      {modes.length > 1 && (
        <div className="flex items-center gap-2">
          <span aria-hidden className="shrink-0 text-sm text-muted-foreground max-sm:hidden">
            {labels.groupedBy}
          </span>
          <div
            role="tablist"
            aria-label={labels.groupedBy}
            className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]"
          >
            {modes.map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                id={`${id}-${m}`}
                aria-selected={mode === m}
                aria-controls={`${id}-panel`}
                onClick={() => setMode(m)}
                className={cn(
                  "min-h-11 shrink-0 rounded-lg border px-3 text-sm",
                  mode === m
                    ? "border-brand bg-brand/15 font-medium text-foreground"
                    : "border-border text-muted-foreground hover:border-brand/60 hover:text-foreground",
                )}
              >
                {labels.modes[m]}
              </button>
            ))}
          </div>
        </div>
      )}
      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-${mode}`}
        className="space-y-8"
      >
        {groups.map((g) => (
          <GroupBlock
            key={`${mode}-${g.key}`}
            group={g}
            labels={labels}
            anchor={
              mode === "theme" && g.key !== "rest"
                ? `theme-${g.key}`
                : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}
