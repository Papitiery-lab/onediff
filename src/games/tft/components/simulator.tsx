"use client";
/* eslint-disable @next/next/no-img-element -- Data Dragon icons */

import { Pause, Play, RotateCcw, Star, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/components/common/toaster";
import { cn } from "@/lib/utils";
import type { BuilderItem } from "../builder-data";
import { autoPlace, COLS, decodeTeam, encodeTeam, MAX_ITEMS, ROWS, toGlobal, toLocal, type PlacedUnit, type Side } from "../board";
import { useSavedTeams } from "../saved";
import { FRAME, simulate, sumBonus, toSimUnit, type SimResult, type SimUnit } from "../sim";
import { applyTraits, type AppliedTrait } from "../rules";
import { championProfile, itemFit } from "../item-advice";
import { suggestTeams, type BuilderChampion, type BuilderTrait } from "../team";

const MAX_SIDE = 10;
// Pointy-top hexagons: a hex is 1/(COLS+0.5) of the board's width, and 2/sqrt(3) times that tall.
const W = 1 / (COLS + 0.5);
const HEX_H = (2 / Math.sqrt(3)) * W;
const TOTAL_H = ((ROWS - 1) * 0.75 + 1) * HEX_H;
const HEX = "polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)";
const center = (row: number, col: number) => ({ left: `${(col + 0.5 + (row & 1 ? 0.5 : 0)) * W * 100}%`, top: `${((row * 0.75 + 0.5) * HEX_H * 100) / TOTAL_H}%` });

type Teams = Record<Side, PlacedUnit[]>;

/** The traits of a champion as tiny icons (its name on hover). */
function TraitIcons({ names, traits, className }: { names: string[]; traits: BuilderTrait[]; className?: string }) {
  const icons = names.map((n) => traits.find((x) => x.name === n)).filter((x): x is BuilderTrait => !!x?.icon);
  if (icons.length === 0) return null;
  return (
    <span className={cn("flex items-center justify-center gap-0.5", className)}>
      {icons.map((x) => (
        <img key={x.id} src={x.icon} alt="" title={x.name} width={14} height={14} loading="lazy" className="size-3.5 rounded-sm" />
      ))}
    </span>
  );
}

function Label({ name }: { name: string }) {
  return <span className="block w-full truncate text-center text-xs leading-tight opacity-70">{name}</span>;
}

function Palette({ champions, traits, target, counts, onTarget, onAdd, onDragChamp }: { champions: BuilderChampion[]; traits: BuilderTrait[]; target: Side; counts: Record<Side, number>; onTarget: (s: Side) => void; onAdd: (id: string) => void; onDragChamp: (id: string | null) => void }) {
  const t = useTranslations("Tft");
  const [q, setQ] = useState("");
  const [cost, setCost] = useState<number | null>(null);
  const [trait, setTrait] = useState<string | null>(null);
  const costs = useMemo(() => [...new Set(champions.map((c) => c.cost))].sort((a, b) => a - b), [champions]);
  const used = useMemo(() => traits.filter((x) => champions.some((c) => c.traits.includes(x.name))), [traits, champions]);
  const list = champions.filter((c) => (cost === null || c.cost === cost) && (trait === null || c.traits.includes(trait)) && (!q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("simAddTo")}>
        <span className="text-sm text-muted-foreground">{t("simAddTo")}</span>
        {(["a", "b"] as const).map((s) => (
          <button key={s} type="button" aria-pressed={target === s} onClick={() => onTarget(s)} className={cn("rounded-md border px-3 py-1.5 text-sm", target === s ? (s === "a" ? "border-success/60 bg-success/15 text-success" : "border-danger/60 bg-danger/15 text-danger") : "border-border text-muted-foreground hover:text-foreground")}>
            {s === "a" ? t("simTeamA") : t("simTeamB")} · {counts[s]}/{MAX_SIDE}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("simPick")} placeholder={t("simPick")} className="h-9 min-w-0 flex-1 rounded-md border border-border bg-card px-3 text-base sm:max-w-xs sm:text-sm" />
        <div className="flex flex-wrap gap-1" role="group" aria-label={t("teamFilterCost")}>
          {[null, ...costs].map((c) => (
            <button key={c ?? "all"} type="button" aria-pressed={cost === c} onClick={() => setCost(c)} className={cn("rounded-md border px-2.5 py-1.5 text-sm", cost === c ? "border-info/60 bg-info/15" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {c === null ? t("all") : c <= 5 ? t("cost", { n: c }) : t("special")}
            </button>
          ))}
        </div>
      </div>
      <ul className="flex gap-1 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible" aria-label={t("simFilterTrait")}>
        {used.map((x) => (
          <li key={x.id} className="shrink-0">
            <button type="button" aria-pressed={trait === x.name} onClick={() => setTrait(trait === x.name ? null : x.name)} title={x.name} className={cn("flex w-14 flex-col items-center gap-0.5 rounded-md border p-1", trait === x.name ? "border-info/60 bg-info/15" : "border-transparent hover:border-border")}>
              {x.icon && <img src={x.icon} alt="" width={20} height={20} className="size-5" />}
              <span className="block w-full truncate text-center text-xs leading-tight opacity-70">{x.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <ul className="grid grid-cols-5 gap-1.5 sm:grid-cols-8 lg:grid-cols-10">
        {list.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", `champ:${c.id}`);
                e.dataTransfer.effectAllowed = "copy";
                onDragChamp(c.id);
              }}
              onDragEnd={() => onDragChamp(null)}
              onClick={() => onAdd(c.id)}
              title={c.name}
              className="w-full rounded-lg border border-transparent p-1 transition-colors hover:border-brand/60 active:scale-95"
            >
              <img src={c.icon} alt="" width={48} height={48} loading="lazy" draggable={false} className="aspect-square w-full rounded-md" />
              <Label name={c.name} />
              <TraitIcons names={c.traits} traits={traits} className="mt-0.5" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

type ItemTab = "suggested" | "complete" | "component" | "all";

/** Items to wear: the ones that suit the champion first, then complete items, components alone, or everything. */
function ItemPicker({ items, champion, onPick }: { items: BuilderItem[]; champion?: BuilderChampion; onPick: (id: string) => void }) {
  const t = useTranslations("Tft");
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<ItemTab>(champion ? "suggested" : "complete");
  const profile = useMemo(() => (champion ? championProfile(champion) : null), [champion]);
  const fit = (i: BuilderItem) => (profile ? itemFit(profile, i.bonus) : 0);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const byName = items.filter((i) => !needle || i.name.toLowerCase().includes(needle));
    const sorted = (xs: BuilderItem[]) => [...xs].sort((a, b) => fit(b) - fit(a));
    if (needle) return sorted(byName);
    if (tab === "suggested") return sorted(items.filter((i) => i.kind === "complete" && fit(i) > 0)).slice(0, 12);
    if (tab === "complete") return sorted(items.filter((i) => i.kind === "complete"));
    if (tab === "component") return sorted(items.filter((i) => i.kind === "component"));
    return sorted(byName);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fit follows profile
  }, [items, q, tab, profile]);
  const tabs: ItemTab[] = champion ? ["suggested", "complete", "component", "all"] : ["complete", "component", "all"];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1" role="group" aria-label={t("simItems")}>
        {tabs.map((k) => (
          <button key={k} type="button" aria-pressed={tab === k && !q.trim()} onClick={() => setTab(k)} className={cn("rounded-md border px-2 py-1 text-xs", tab === k && !q.trim() ? "border-info/60 bg-info/15" : "border-border text-muted-foreground hover:text-foreground")}>
            {t(`simItemsTab_${k}`)}
          </button>
        ))}
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("simPickItem")} placeholder={t("simPickItem")} className="h-9 w-full rounded-md border border-border bg-background px-3 text-base sm:text-sm" />
      <ul className="grid max-h-48 grid-cols-5 gap-1 overflow-y-auto sm:grid-cols-6">
        {list.map((i) => (
          <li key={i.id}>
            <button type="button" onClick={() => onPick(i.id)} title={i.name} className="w-full rounded-md border border-transparent p-0.5 hover:border-brand/60">
              <img src={i.icon} alt="" width={36} height={36} loading="lazy" className="aspect-square w-full rounded" />
              <Label name={i.name} />
            </button>
          </li>
        ))}
      </ul>
      {tab === "suggested" && !q.trim() && <p className="text-xs text-muted-foreground">{t("simItemsSuggestedHint")}</p>}
    </div>
  );
}

export function Simulator({
  champions, traits, items, initialA, initialB,
}: {
  champions: BuilderChampion[];
  traits: BuilderTrait[];
  items: BuilderItem[];
  initialA: string;
  initialB: string;
}) {
  const t = useTranslations("Tft");
  const byId = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);
  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const known = useMemo(() => new Set(champions.map((c) => c.id)), [champions]);
  const rangeOf = (id: string) => byId.get(id)?.stats?.range ?? 1;
  const [teams, setTeams] = useState<Teams>(() => ({ a: decodeTeam(initialA, known, rangeOf, MAX_SIDE), b: decodeTeam(initialB, known, rangeOf, MAX_SIDE) }));
  const [target, setTarget] = useState<Side>("a");
  const [selected, setSelected] = useState<{ side: Side; index: number } | null>(null);
  const [itemSlot, setItemSlot] = useState(false);
  const [result, setResult] = useState<SimResult | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [name, setName] = useState("");
  const saved = useSavedTeams();
  const suggestions = useMemo(() => suggestTeams(champions, traits, 8, 4), [champions, traits]);

  // The board lives in the link so a fight can be shared.
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const s of ["a", "b"] as const) {
      if (teams[s].length) url.searchParams.set(s, encodeTeam(teams[s]));
      else url.searchParams.delete(s);
    }
    window.history.replaceState(null, "", url);
  }, [teams]);

  // Playback: one step per frame of the simulation; stops by itself at the end, on pause and when the page is left.
  useEffect(() => {
    if (!playing || !result) return;
    const id = setInterval(() => {
      setStep((s) => {
        if (s >= result.frames.length - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, FRAME * 1000);
    return () => clearInterval(id);
  }, [playing, result]);

  const flat = useMemo(() => {
    const out: { side: Side; unit: PlacedUnit; index: number }[] = [];
    for (const side of ["a", "b"] as const) teams[side].forEach((unit, index) => out.push({ side, unit, index }));
    return out;
  }, [teams]);
  // Both armies with the bonuses of their traits; `applied` lists the traits of each side and whether they are played.
  const { simUnits, applied } = useMemo(() => {
    const out: SimUnit[] = new Array(flat.length);
    const applied: Record<Side, AppliedTrait[]> = { a: [], b: [] };
    for (const side of ["a", "b"] as const) {
      const idx = flat.map((f, i) => (f.side === side ? i : -1)).filter((i) => i >= 0);
      const army = idx.map((i) => ({ champ: byId.get(flat[i].unit.champ)!, star: flat[i].unit.star, items: flat[i].unit.items.length, row: flat[i].unit.r }));
      const r = applyTraits(army, traits);
      applied[side] = r.applied;
      idx.forEach((i, k) => {
        const { unit } = flat[i];
        const g = toGlobal(side, unit.r, unit.c);
        out[i] = toSimUnit(army[k].champ, { side, row: g.row, col: g.col, star: unit.star, bonus: sumBonus(unit.items.map((it) => itemById.get(it)?.bonus)), mods: r.mods[k] });
      });
    }
    return { simUnits: out, applied };
  }, [flat, byId, itemById, traits]);

  const edit = (fn: (cur: Teams) => Teams) => {
    setPlaying(false);
    setResult(null);
    setStep(0);
    setTeams(fn);
  };
  const frame = result?.frames[Math.min(step, result.frames.length - 1)];
  const running = !!result;
  const done = !!result && step >= result.frames.length - 1;

  // What is being dragged: a unit of the board or a champion of the list.
  const drag = useRef<{ unit: { side: Side; index: number } } | { champ: string } | null>(null);
  const dragUnit = (side: Side, index: number, e: React.DragEvent) => {
    if (running) return e.preventDefault();
    e.dataTransfer.setData("text/plain", `unit:${side}:${index}`);
    e.dataTransfer.effectAllowed = "move";
    drag.current = { unit: { side, index } };
  };

  /** Move a unit to a hex; on an occupied hex the two units swap places (even across the two sides). */
  const moveUnit = (from: { side: Side; index: number }, row: number, col: number) => {
    const moving = teams[from.side][from.index];
    if (!moving) return;
    const dest = toLocal(row, col);
    const at = teams[dest.side].findIndex((u) => u.r === dest.r && u.c === dest.c);
    if (at >= 0) {
      if (dest.side === from.side && at === from.index) return;
      const other = teams[dest.side][at];
      edit((cur) => {
        if (dest.side === from.side) {
          const list = cur[dest.side].map((u, i) => (i === from.index ? { ...moving, r: dest.r, c: dest.c } : i === at ? { ...other, r: moving.r, c: moving.c } : u));
          return { ...cur, [dest.side]: list };
        }
        return {
          ...cur,
          [from.side]: cur[from.side].map((u, i) => (i === from.index ? { ...other, r: moving.r, c: moving.c } : u)),
          [dest.side]: cur[dest.side].map((u, i) => (i === at ? { ...moving, r: dest.r, c: dest.c } : u)),
        };
      });
      setSelected(dest.side === from.side ? from : { side: dest.side, index: at });
      return;
    }
    if (dest.side !== from.side && teams[dest.side].length >= MAX_SIDE) return toast(t("simFull", { max: MAX_SIDE }));
    edit((cur) => {
      const rest = cur[from.side].filter((_, i) => i !== from.index);
      if (dest.side === from.side) return { ...cur, [dest.side]: [...rest, { ...moving, r: dest.r, c: dest.c }] };
      return { ...cur, [from.side]: rest, [dest.side]: [...cur[dest.side], { ...moving, r: dest.r, c: dest.c }] };
    });
    setSelected({ side: dest.side, index: dest.side === from.side ? teams[dest.side].length - 1 : teams[dest.side].length });
  };

  /** A champion of the list dropped on a free hex: it lands there, on that hex's side. */
  const dropChampion = (id: string, row: number, col: number) => {
    const dest = toLocal(row, col);
    if (teams[dest.side].some((u) => u.r === dest.r && u.c === dest.c)) return;
    if (teams[dest.side].length >= MAX_SIDE) return toast(t("simFull", { max: MAX_SIDE }));
    setSelected({ side: dest.side, index: teams[dest.side].length });
    setItemSlot(false);
    edit((cur) => ({ ...cur, [dest.side]: [...cur[dest.side], { champ: id, r: dest.r, c: dest.c, star: 1, items: [] }] }));
  };

  const onDrop = (row: number, col: number, e: React.DragEvent) => {
    e.preventDefault();
    const d = drag.current;
    drag.current = null;
    if (running || !d) return;
    if ("unit" in d) moveUnit(d.unit, row, col);
    else dropChampion(d.champ, row, col);
  };
  const allowDrop = (e: React.DragEvent) => {
    if (!running && drag.current) e.preventDefault();
  };

  const onCell = (row: number, col: number) => {
    if (running) return;
    const { side, r, c } = toLocal(row, col);
    const at = teams[side].findIndex((u) => u.r === r && u.c === c);
    if (at >= 0) {
      // Tap a unit to select it (to set stars and items); tap it again to let it go. Swapping is by drag only.
      if (selected && selected.side === side && selected.index === at) {
        setSelected(null);
        setItemSlot(false);
        return;
      }
      setSelected({ side, index: at });
      setItemSlot(false);
      return;
    }
    if (selected) moveUnit(selected, row, col);
  };

  const sel = selected ? teams[selected.side][selected.index] : undefined;
  const selChamp = sel ? byId.get(sel.champ) : undefined;
  const patchSel = (fn: (u: PlacedUnit) => PlacedUnit) => {
    if (!selected) return;
    edit((cur) => ({ ...cur, [selected.side]: cur[selected.side].map((u, i) => (i === selected.index ? fn(u) : u)) }));
  };
  // One tap on a champion puts it on the chosen side, melee in front and ranged behind, in the first free spot.
  const addUnit = (id: string) => {
    if (teams[target].length >= MAX_SIDE) return toast(t("simFull", { max: MAX_SIDE }));
    const [unit] = autoPlace([{ id, range: rangeOf(id) }], teams[target]);
    if (!unit) return toast(t("simFull", { max: MAX_SIDE }));
    setSelected({ side: target, index: teams[target].length });
    setItemSlot(false);
    edit((cur) => ({ ...cur, [target]: [...cur[target], unit] }));
  };
  const removeSel = () => {
    if (!selected) return;
    edit((cur) => ({ ...cur, [selected.side]: cur[selected.side].filter((_, i) => i !== selected.index) }));
    setSelected(null);
  };
  const start = () => {
    const r = simulate(simUnits);
    setSelected(null);
    setResult(r);
    setStep(0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) setStep(r.frames.length - 1);
    else setPlaying(true);
  };
  const reset = () => {
    setPlaying(false);
    setResult(null);
    setStep(0);
  };
  const load = (side: Side, units: PlacedUnit[]) => {
    setSelected(null);
    edit((cur) => ({ ...cur, [side]: units.filter((u) => known.has(u.champ)).slice(0, MAX_SIDE) }));
  };
  const loadIds = (side: Side, ids: string[]) => load(side, autoPlace(ids.map((id) => ({ id, range: rangeOf(id) }))));

  const log = result ? result.events.filter((e) => !frame || e.t <= frame.t).slice(-12).reverse() : [];
  const ready = teams.a.length > 0 && teams.b.length > 0;

  const editor = (
    <>
  {!running && sel && selChamp ? (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4" aria-label={selChamp.name}>
      <div className="flex items-center gap-3">
        <img src={selChamp.icon} alt="" width={48} height={48} className="size-12 rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{selChamp.name}</p>
          <p className="text-xs text-muted-foreground">{t("simMoveHint")}</p>
        </div>
        <button type="button" onClick={removeSel} aria-label={t("simRemoveUnit")} title={t("simRemoveUnit")} className="rounded-md border border-border p-2 hover:bg-muted hover:text-danger">
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">{t("simStars")}</p>
        <div className="flex gap-1" role="group" aria-label={t("simStars")}>
          {([1, 2, 3] as const).map((n) => (
            <button key={n} type="button" aria-pressed={sel.star === n} onClick={() => patchSel((u) => ({ ...u, star: n }))} className={cn("flex h-9 flex-1 items-center justify-center gap-0.5 rounded-md border", sel.star === n ? "border-info/60 bg-info/15" : "border-border hover:bg-muted")}>
              {Array.from({ length: n }, (_, k) => <Star key={k} className="size-3.5 fill-current text-mustard-text" aria-hidden />)}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">{t("simItems")}</p>
        <div className="flex flex-wrap gap-2">
          {sel.items.map((id, k) => (
            <button key={`${id}-${k}`} type="button" onClick={() => patchSel((u) => ({ ...u, items: u.items.filter((_, i) => i !== k) }))} title={itemById.get(id)?.name} aria-label={t("teamRemove", { name: itemById.get(id)?.name ?? id })} className="relative rounded-md border border-border p-0.5 hover:border-danger/60">
              <img src={itemById.get(id)?.icon} alt="" width={36} height={36} className="size-9 rounded" />
            </button>
          ))}
          {sel.items.length < MAX_ITEMS && (
            <button type="button" aria-pressed={itemSlot} onClick={() => setItemSlot((v) => !v)} className="flex size-10 items-center justify-center rounded-md border border-dashed border-border text-lg text-muted-foreground hover:text-foreground">
              +
            </button>
          )}
        </div>
        {itemSlot && sel.items.length < MAX_ITEMS && (
          <ItemPicker
            items={items}
            champion={selChamp}
            onPick={(id) => {
              patchSel((u) => ({ ...u, items: [...u.items, id] }));
              setItemSlot(false);
            }}
          />
        )}
      </div>
    </section>
  ) : (
    !running && <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">{t("simSelectHint")}</p>
  )}
    </>
  );

  return (
    <div className="space-y-5">
      <p className="max-w-prose text-sm text-muted-foreground">{t("simBoardHint")}</p>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-md bg-danger/15 px-2 py-1 text-danger">{t("simTeamB")} · {teams.b.length}/{MAX_SIDE}</span>
            <span className="rounded-md bg-success/15 px-2 py-1 text-success">{t("simTeamA")} · {teams.a.length}/{MAX_SIDE}</span>
          </div>

          <div className={cn("relative mx-auto w-full max-w-3xl overflow-hidden rounded-xl border border-border bg-card", running && "max-lg:sticky max-lg:top-[calc(var(--header-h)+0.5rem)] max-lg:z-10 max-lg:shadow-lg")} style={{ aspectRatio: `1 / ${TOTAL_H}` }}>
            {Array.from({ length: ROWS }, (_, row) =>
              Array.from({ length: COLS }, (_, col) => {
                const { side, r, c } = toLocal(row, col);
                const occupied = teams[side].some((u) => u.r === r && u.c === c);
                return (
                  <button
                    key={`${row}-${col}`}
                    type="button"
                    disabled={running}
                    onClick={() => onCell(row, col)}
                    onDragOver={allowDrop}
                    onDrop={(e) => onDrop(row, col, e)}
                    aria-label={`${side === "a" ? t("simTeamA") : t("simTeamB")} ${r + 1}-${c + 1}`}
                    className={cn("absolute -translate-x-1/2 -translate-y-1/2 transition-colors", side === "a" ? "bg-success/10 hover:bg-success/30" : "bg-danger/10 hover:bg-danger/30", occupied && "pointer-events-none")}
                    style={{ ...center(row, col), width: `${W * 100 - 0.6}%`, height: `${(HEX_H * 100) / TOTAL_H - 0.6}%`, clipPath: HEX }}
                  />
                );
              }),
            )}
            {flat.map(({ side, unit, index }, i) => {
              const g = frame ? frame.pos[i] : toGlobal(side, unit.r, unit.c);
              const ch = byId.get(unit.champ);
              if (!ch) return null;
              const hp = frame ? frame.hp[i] : simUnits[i].hp;
              const dead = frame ? hp <= 0 : false;
              const pct = Math.max(0, Math.min(100, (hp / simUnits[i].hp) * 100));
              const shieldPct = frame ? Math.max(0, Math.min(100, (frame.shield[i] / simUnits[i].hp) * 100)) : 0;
              const isSel = !running && selected?.side === side && selected.index === index;
              return (
                <button
                  key={`${side}-${index}-${unit.champ}`}
                  type="button"
                  disabled={running}
                  draggable={!running}
                  onDragStart={(e) => dragUnit(side, index, e)}
                  onDragEnd={() => (drag.current = null)}
                  onDragOver={allowDrop}
                  onDrop={(e) => onDrop(toGlobal(side, unit.r, unit.c).row, toGlobal(side, unit.r, unit.c).col, e)}
                  onClick={() => onCell(toGlobal(side, unit.r, unit.c).row, toGlobal(side, unit.r, unit.c).col)}
                  aria-label={ch.name}
                  className={cn("absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-[left,top,opacity] duration-200 ease-linear", dead && "opacity-0", running && "pointer-events-none")}
                  style={{ ...center(g.row, g.col), width: `${W * 100 * 0.92}%` }}
                >
                  <span className="relative block w-[78%]">
                    <img src={ch.icon} alt="" draggable={false} className={cn("aspect-square w-full rounded-lg border-2", side === "a" ? "border-success" : "border-danger", isSel && "ring-2 ring-info")} />
                    <span className="pointer-events-none absolute top-0 left-0 hidden -translate-x-1/3 flex-col gap-px sm:flex">
                      {ch.traits.slice(0, 3).map((n) => {
                        const tr = traits.find((x) => x.name === n);
                        return tr?.icon ? <img key={n} src={tr.icon} alt="" title={n} className="size-3 rounded-sm bg-background/70" /> : null;
                      })}
                    </span>
                    {unit.star > 1 && (
                      <span className="absolute -top-1 left-1/2 flex -translate-x-1/2 text-mustard-text" aria-label={`${unit.star}`}>
                        {Array.from({ length: unit.star }, (_, k) => <Star key={k} className="size-2.5 fill-current sm:size-3" aria-hidden />)}
                      </span>
                    )}
                    {unit.items.length > 0 && (
                      <span className="absolute inset-x-0 -bottom-1 flex justify-center">
                        {unit.items.map((it, k) => <img key={k} src={itemById.get(it)?.icon} alt="" className="size-3 rounded-sm border border-background sm:size-3.5" />)}
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block w-full truncate text-center text-xs leading-none text-foreground opacity-70 sm:text-xs">{ch.name}</span>
                  {running && (
                    <span className="mt-0.5 block h-1 w-[78%] overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={ch.name}>
                      <span className="relative block h-full w-full">
                        <span className={cn("absolute inset-y-0 left-0 rounded-full transition-[width] duration-200 ease-linear", side === "a" ? "bg-success" : "bg-danger")} style={{ width: `${pct}%` }} />
                        <span className="absolute inset-y-0 rounded-full bg-info/80 transition-[width] duration-200 ease-linear" style={{ left: `${pct}%`, width: `${Math.min(shieldPct, 100 - pct)}%` }} />
                      </span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!running ? (
              <button type="button" disabled={!ready} onClick={start} className="flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-medium text-brand-foreground disabled:opacity-40">
                <Play className="size-4" aria-hidden />
                {t("simStart")}
              </button>
            ) : (
              <>
                {done ? (
                  <button type="button" onClick={start} className="flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-medium text-brand-foreground">
                    <RotateCcw className="size-4" aria-hidden />
                    {t("simRestart")}
                  </button>
                ) : (
                  <button type="button" onClick={() => setPlaying((p) => !p)} className="flex h-11 items-center gap-2 rounded-md bg-brand px-5 text-sm font-medium text-brand-foreground">
                    {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
                    {playing ? t("simPause") : t("simResume")}
                  </button>
                )}
                <button type="button" onClick={reset} className="h-11 rounded-md border border-border px-4 text-sm hover:bg-muted">
                  {t("simReset")}
                </button>
              </>
            )}
            {!ready && <p className="text-sm text-muted-foreground">{t("simNeed")}</p>}
          </div>

          {done && result && (
            <p aria-live="polite" className={cn("rounded-xl border p-3 text-lg font-semibold", result.winner === "a" ? "border-success/50 text-success" : result.winner === "b" ? "border-danger/50 text-danger" : "border-border")}>
              {result.winner === "a" ? t("simWinA") : result.winner === "b" ? t("simWinB") : t("simDraw")}
              {result.winner !== "draw" && <span className="ml-2 text-sm font-normal text-muted-foreground">{t("simSurvivors", { n: result.survivors })} · {t("simTime", { s: result.seconds })}</span>}
            </p>
          )}
          {result && frame && (
            <section className="space-y-1 overflow-x-auto">
              <h3 className="text-sm font-semibold">{done ? t("simStatsTitle") : t("simStatsLive")}</h3>
              <table className="w-full min-w-[26rem] text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th className="py-1 font-normal">{t("simStatUnit")}</th>
                    <th className="font-normal">{t("simStatDamage")}</th>
                    <th className="font-normal">{t("simStatTaken")}</th>
                    <th className="font-normal">{t("simStatHealed")}</th>
                    <th className="font-normal">{t("simStatShield")}</th>
                    <th className="font-normal">{t("simStatCasts")}</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const rows = simUnits.map((u, i) => ({ u, i, s: frame.stats[i] })).sort((x, y) => y.s.damage - x.s.damage);
                    const max = Math.max(1, ...rows.map((r) => r.s.damage));
                    return rows.map(({ u, i, s }) => (
                      <tr key={i} className={cn("border-t border-border/60", frame.hp[i] <= 0 && "opacity-60")}>
                        <td className={cn("py-1", u.side === "a" ? "text-success" : "text-danger")}>{u.name}</td>
                        <td className="min-w-24">
                          <span className="relative block h-5 overflow-hidden rounded bg-muted/40">
                            <span className={cn("absolute inset-y-0 left-0 transition-[width] duration-200 ease-linear", u.side === "a" ? "bg-success/40" : "bg-danger/40")} style={{ width: `${(s.damage / max) * 100}%` }} />
                            <span className="relative px-1.5 font-mono text-xs leading-5">{Math.round(s.damage)}</span>
                          </span>
                        </td>
                        <td className="font-mono">{Math.round(s.taken)}</td>
                        <td className="font-mono">{Math.round(s.healed)}</td>
                        <td className="font-mono">{Math.round(s.shielded)}</td>
                        <td className="font-mono">{s.casts}</td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </section>
          )}
          {(["a", "b"] as const).map((side) =>
            applied[side].length > 0 ? (
              <section key={side} className="space-y-1">
                <h3 className={cn("text-sm font-semibold", side === "a" ? "text-success" : "text-danger")}>{t("simTraits", { team: side === "a" ? t("simTeamA") : t("simTeamB") })}</h3>
                <ul className="flex flex-wrap gap-1.5">
                  {applied[side].map((a) => (
                    <li key={a.trait.id} title={a.simulated ? t("simTraitSim") : t("simTraitNot")} className={cn("flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs", a.simulated ? "border-info/50 bg-info/10" : "border-border text-muted-foreground")}>
                      {a.trait.icon && <img src={a.trait.icon} alt="" className="size-4" />}
                      {a.trait.name} {a.count}
                      {!a.simulated && <span className="opacity-70">· {t("simTraitNot")}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null,
          )}
          <p className="text-xs text-muted-foreground">{t("simModelNote")}</p>
          {running && (
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">{t("simLog")}</h3>
              <ul className="space-y-0.5 text-sm text-muted-foreground">
                {log.map((e, i) => (
                  <li key={`${e.t}-${e.unit}-${e.kind}-${i}`}>
                    <span className="mr-2 font-mono text-xs">{t("simTime", { s: e.t })}</span>
                    {e.kind === "cast" ? t("simCast", { name: simUnits[e.unit].name, ability: simUnits[e.unit].ability ?? "" }) : t("simDeath", { name: simUnits[e.unit].name })}
                    {e.kind === "cast" && (
                      <span className="ml-1 text-xs">
                        {[e.damage ? t("simFxDamage", { n: Math.round(e.damage), targets: e.targets ?? 1 }) : "", e.shield ? t("simFxShield", { n: Math.round(e.shield) }) : "", e.heal ? t("simFxHeal", { n: Math.round(e.heal) }) : "", e.stun ? t("simFxStun", { s: e.stun }) : ""].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="lg:hidden">{editor}</div>
          {!running && <Palette champions={champions} traits={traits} target={target} counts={{ a: teams.a.length, b: teams.b.length }} onTarget={setTarget} onAdd={addUnit} onDragChamp={(id) => (drag.current = id ? { champ: id } : null)} />}
        </div>

        <aside className="min-w-0 space-y-4">
          <div className="hidden lg:block">{editor}</div>

          <section className="space-y-2 rounded-xl border border-border bg-card p-4">
            <h2 className="text-lg font-bold tracking-tight">{t("simMyTeams")}</h2>
            <div className="flex gap-2">
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} aria-label={t("simSaveName")} placeholder={t("simSaveName")} className="h-9 min-w-0 flex-1 rounded-md border border-border bg-background px-3 text-base sm:text-sm" />
            </div>
            <div className="flex flex-wrap gap-2">
              {(["a", "b"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={teams[s].length === 0}
                  onClick={() => {
                    saved.save(name, teams[s]);
                    setName("");
                    toast(t("simSaved"));
                  }}
                  className="h-9 rounded-md border border-border px-3 text-sm hover:bg-muted disabled:opacity-40"
                >
                  {s === "a" ? t("simSaveA") : t("simSaveB")}
                </button>
              ))}
            </div>
            {saved.synced && <p className="mb-2 text-xs text-teal-text">{t("simSyncOn")}</p>}
            {saved.teams.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("simNoTeams")}</p>
            ) : (
              <ul className="space-y-2">
                {saved.teams.map((tm) => (
                  <li key={tm.id} className="space-y-1 rounded-lg border border-border p-2">
                    <div className="flex items-center gap-2">
                      <p className="min-w-0 flex-1 truncate text-sm font-medium">{tm.name}</p>
                      <button type="button" onClick={() => { saved.remove(tm.id); toast(t("simDeleted")); }} aria-label={t("simDelete", { name: tm.name })} className="rounded-md p-1.5 text-muted-foreground hover:text-danger">
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-0.5">
                      {tm.units.map((u, k) => (byId.get(u.champ) ? <img key={k} src={byId.get(u.champ)!.icon} alt="" title={byId.get(u.champ)!.name} className="size-6 rounded" /> : null))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button type="button" onClick={() => load("a", tm.units)} className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted">{t("simLoadA")}</button>
                      <button type="button" onClick={() => load("b", tm.units)} className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted">{t("simLoadB")}</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {suggestions.length > 0 && (
            <section className="space-y-2 rounded-xl border border-border bg-card p-4">
              <h2 className="text-lg font-bold tracking-tight">{t("simSuggest")}</h2>
              <p className="text-xs text-muted-foreground">{t("simSuggestHint")}</p>
              <ul className="space-y-2">
                {suggestions.map((s) => (
                  <li key={s.name} className="space-y-1 rounded-lg border border-border p-2">
                    <p className="text-sm font-medium">{t("simSuggestName", { name: s.name })}</p>
                    <div className="flex flex-wrap gap-0.5">
                      {s.ids.map((id) => <img key={id} src={byId.get(id)?.icon} alt="" title={byId.get(id)?.name} className="size-6 rounded" />)}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button type="button" onClick={() => loadIds("a", s.ids)} className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted">{t("simLoadA")}</button>
                      <button type="button" onClick={() => loadIds("b", s.ids)} className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted">{t("simLoadB")}</button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

    </div>
  );
}
