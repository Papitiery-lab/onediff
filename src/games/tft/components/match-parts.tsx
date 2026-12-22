/* eslint-disable @next/next/no-img-element */
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TftData } from "../data/ddragon";
import type { TftParticipant, TftUnit } from "../riot/client";

// Pieces of a TFT game shared by the profile rows and the full analysis. Riot's ids carry the set ("TFT19_Ahri"), the
// files of Data Dragon may too ("DA_19_Ahri"): units, traits and items are matched on their exact id, then on their last word.

const tail = (id: string) => id.split("_").pop()!.toLowerCase();

export type Lookup = {
  unit: (id: string) => { name: string; icon: string; cost: number } | undefined;
  item: (id: string) => { name: string; icon: string } | undefined;
  trait: (id: string) => { name: string; icon: string } | undefined;
  augment: (id: string) => { name: string; icon: string } | undefined;
};

function index<T extends { id: string }>(xs: T[]) {
  const exact = new Map(xs.map((x) => [x.id.toLowerCase(), x]));
  const last = new Map(xs.map((x) => [tail(x.id), x]));
  return (id: string) => exact.get(id.toLowerCase()) ?? last.get(tail(id));
}

export function makeLookup(d: TftData | null): Lookup {
  if (!d) return { unit: () => undefined, item: () => undefined, trait: () => undefined, augment: () => undefined };
  return { unit: index(d.champions), item: index(d.items), trait: index(d.traits), augment: index(d.augments) };
}

/** "TFT19_Ahri" → "Ahri" when the files do not know the unit. */
export const plainName = (id: string) => id.split("_").pop()!.replace(/([a-z])([A-Z])/g, "$1 $2");

const COST_BORDER = ["border-border", "border-zinc-400", "border-emerald-500", "border-sky-500", "border-fuchsia-500", "border-amber-400"];

export function UnitIcon({ u, lk, size = 40 }: { u: TftUnit; lk: Lookup; size?: number }) {
  const c = lk.unit(u.character_id);
  const name = c?.name ?? plainName(u.character_id);
  return (
    <li className="flex w-11 shrink-0 flex-col items-center gap-0.5" title={name}>
      <span className="flex h-3 items-center text-mustard-text" aria-label={`${u.tier}★`}>
        {Array.from({ length: Math.min(u.tier, 3) }, (_, i) => (
          <Star key={i} className="size-2.5 fill-current" aria-hidden />
        ))}
      </span>
      {c ? (
        <img src={c.icon} alt={name} width={size} height={size} loading="lazy" className={cn("rounded-md border-2", COST_BORDER[Math.min(c.cost, 5)])} style={{ width: size, height: size }} />
      ) : (
        <span className="grid place-items-center rounded-md border-2 border-border bg-muted text-[10px]" style={{ width: size, height: size }}>
          {name.slice(0, 3)}
        </span>
      )}
      <span className="flex h-3.5 gap-px">
        {(u.itemNames ?? []).slice(0, 3).map((it, i) => {
          const x = lk.item(it);
          return x ? <img key={i} src={x.icon} alt={x.name} title={x.name} width={13} height={13} loading="lazy" className="size-3.5 rounded-sm" /> : <span key={i} className="size-3.5 rounded-sm bg-muted" />;
        })}
      </span>
    </li>
  );
}

export function Units({ p, lk, size }: { p: TftParticipant; lk: Lookup; size?: number }) {
  const units = [...p.units].sort((a, b) => (lk.unit(b.character_id)?.cost ?? b.rarity ?? 0) - (lk.unit(a.character_id)?.cost ?? a.rarity ?? 0) || b.tier - a.tier);
  return <ul className="flex flex-wrap gap-1">{units.map((u, i) => <UnitIcon key={i} u={u} lk={lk} size={size} />)}</ul>;
}

const STYLE = ["", "bg-amber-700/30", "bg-zinc-400/30", "bg-amber-400/30", "bg-cyan-400/30"];

/** The active traits, biggest tier first. */
export function Traits({ p, lk }: { p: TftParticipant; lk: Lookup }) {
  const list = [...p.traits].sort((a, b) => b.style - a.style || b.num_units - a.num_units);
  return (
    <ul className="flex flex-wrap gap-1">
      {list.map((tr) => {
        const x = lk.trait(tr.name);
        return (
          <li key={tr.name} className={cn("flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs", STYLE[tr.style] ?? "bg-muted")} title={x?.name ?? plainName(tr.name)}>
            {x && <img src={x.icon} alt="" width={14} height={14} loading="lazy" className="size-3.5 dark:invert-0" />}
            <span className="font-medium">{tr.num_units}</span>
            <span className="max-w-24 truncate text-muted-foreground">{x?.name ?? plainName(tr.name)}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function Augments({ p, lk }: { p: TftParticipant; lk: Lookup }) {
  return (
    <ul className="flex gap-1">
      {(p.augments ?? []).map((a) => {
        const x = lk.augment(a);
        return x ? <img key={a} src={x.icon} alt={x.name} title={x.name} width={24} height={24} loading="lazy" className="size-6 rounded-md" /> : <li key={a} className="size-6 rounded-md bg-muted" title={plainName(a)} />;
      })}
    </ul>
  );
}

export function PlacementBadge({ n, className }: { n: number; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-lg text-lg font-bold tabular-nums",
        n === 1 ? "bg-mustard text-background" : n <= 4 ? "bg-success/20 text-success" : "bg-danger/15 text-danger",
        className,
      )}
      aria-label={`#${n}`}
    >
      {n}
    </span>
  );
}
