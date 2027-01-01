"use client";

/* Who plays besides the characters: the summons, small, in the order of the turns. */
import { cn } from "@/lib/utils";

export type TurnFace = {
  id: number; /** Its place in the round. */ rank: number; img: string; label: string; hp: number; max: number; side: 0 | 1;
  /** Its turn now. */ playing: boolean; /** The chosen spell can go on it, or would go there. */ reach?: boolean; aimed?: boolean; /** Out of reach of the chosen spell. */ dim?: boolean;
  /** What the chosen spell would do to it. */ told?: string;
};

/** A spell chosen: a vignette stands for the cell of its fighter. Else it opens its sheet. */
export function TurnStrip({ faces, label, onPick, onAim }: { faces: TurnFace[]; label: string; onPick: (id: number, touch: boolean) => void; onAim: (id: number | null) => void }) {
  return (
    <div role="group" aria-label={label} className="fight-mates pointer-events-auto mx-auto flex w-fit max-w-full gap-1.5 overflow-x-auto overscroll-x-contain px-2 pt-1.5">
      {faces.map((f) => (
        <button key={f.id} type="button" aria-label={f.label} aria-pressed={f.aimed}
          onPointerEnter={(e) => { if (e.pointerType === "mouse") onAim(f.id); }} onPointerLeave={() => onAim(null)}
          onClick={(e) => onPick(f.id, (e.nativeEvent as unknown as { pointerType?: string }).pointerType !== "mouse")}
          className={cn("relative flex h-12 w-12 shrink-0 flex-col items-center justify-end overflow-hidden rounded-lg border-2 bg-[#160d12] pb-0.5 hover:border-white/60", f.side ? "border-danger" : "border-[#c79be8]", f.playing && "border-[#ffd98a] ring-1 ring-[#ffd98a]", f.reach && "border-[#7db4ff] ring-2 ring-info", f.aimed && "border-[#ff9d2e] ring-2 ring-[#ff9d2e]", f.dim && "brightness-50")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {f.img && <img src={f.img} alt="" width={28} height={28} className="absolute top-0.5 size-7 rounded-full object-cover" />}
          <span aria-hidden className="absolute top-0 left-0 grid size-4 place-items-center rounded-full bg-black/80 text-[11px] leading-none font-bold text-white ring-1 ring-white/40">{f.rank}</span>
          {f.told && <span className={cn("absolute inset-x-0 top-2 bg-[#160d12]/95 text-center text-xs leading-4 font-extrabold whitespace-nowrap", f.told.startsWith("+") ? "text-[#7be3a0]" : "text-[#ffb14a]")}>{f.told}</span>}
          <span className="relative text-[11px] leading-3 font-bold text-white tabular-nums [text-shadow:0_1px_2px_#000,0_0_3px_#000]">{Math.max(0, Math.round(f.hp))}</span>
          <span className="block h-1 w-[calc(100%-0.5rem)] overflow-hidden rounded-full bg-white/20"><span className={cn("block h-full rounded-full transition-[width] delay-200 duration-500", f.side ? "bg-danger" : "bg-[#c79be8]")} style={{ width: `${Math.max(0, Math.min(1, f.hp / f.max)) * 100}%` }} /></span>
        </button>
      ))}
    </div>
  );
}
