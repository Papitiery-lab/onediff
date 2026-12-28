"use client";

import { useEffect, useId, useRef, type CSSProperties, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import type { SlotId } from "../model";
import { cellAt, iso, key, type Cell, type Field } from "../poutch/grid";
import { ClassFigure } from "./class-figure";

const W = 44;
const TOP = 46; // room above the first row for the characters

/** What the last cast shows on the board. `id` restarts the animation. */
export type Fx = { id: number; from: Cell; to: Cell; color: string; text: string | null; /** Second line, smaller. */ sub?: string; hit: boolean; melee: boolean; /** Nothing was cast: we only say why. */ refused?: boolean };
export type Tint = "range" | "blocked" | "zone" | "walk";

const px = (c: Cell) => {
  const p = iso(c, W);
  return { x: p.x + W / 2, y: p.y + TOP };
};
const diamond = (c: Cell, s = 1) => {
  const { x, y } = px(c);
  return `${x},${y - (W / 4) * s} ${x + (W / 2) * s},${y} ${x},${y + (W / 4) * s} ${x - (W / 2) * s},${y}`;
};
const FILL: Record<Tint, string> = { range: "rgba(59,130,246,.42)", blocked: "rgba(59,130,246,.13)", zone: "rgba(239,68,68,.62)", walk: "rgba(34,197,94,.34)" };

/** A trap on the board. `n`: its rank, 0 for the one being aimed. */
export type TrapMark = { n: number; at: Cell; cells: Cell[]; color: string; label: string };

/** A laid trap, drawn by 1DIFF: open jaws lying on the ground, with the order they were laid in. */
function TrapMarks({ trap }: { trap: TrapMark }) {
  const { x, y } = px(trap.at);
  return (
    <g role={trap.n ? "img" : undefined} aria-label={trap.n ? `${trap.n}. ${trap.label}` : undefined} opacity={trap.n ? 1 : 0.75}>
      {trap.cells.map((c) => <polygon key={key(c)} points={diamond(c, 0.9)} fill={trap.color} fillOpacity={0.3} stroke={trap.color} strokeWidth={1.8} strokeDasharray={trap.n ? undefined : "4 3"} />)}
      <g transform={`translate(${x} ${y})`} strokeLinejoin="round">
        <ellipse rx={14} ry={7} fill="#1d1420" stroke={trap.color} strokeWidth={2} />
        <path d="M-12 -3L-9 1.5L-6.5 -5L-3 0L0 -6.5L3 0L6.5 -5L9 1.5L12 -3M-12 3L-9 -0.5L-6.5 5L-3 1L0 6.5L3 1L6.5 5L9 -0.5L12 3" fill="none" stroke="#f1ece0" strokeWidth={1.5} />
        {trap.n > 0 && (
          <g transform="translate(13 -5)">
            <circle r={7} fill={trap.color} stroke="#fff" strokeWidth={1.4} />
            <text y={3.6} textAnchor="middle" fontSize={10} fontWeight={800} fill="#fff">{trap.n}</text>
          </g>
        )}
      </g>
    </g>
  );
}

/** The training dummy, drawn by 1DIFF: a stuffed sack on a post. */
function Dummy({ x, y, hurt }: { x: number; y: number; hurt: number | null }) {
  return (
    <g style={{ transform: `translate(${x}px, ${y}px)` }} className="motion-safe:transition-transform motion-safe:duration-300" stroke="#2a1a12" strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx={0} cy={1} rx={14} ry={5.5} fill="#000" opacity={0.3} stroke="none" />
      <g key={hurt ?? 0} className={cn(hurt !== null && "poutch-shake")}>
        <path d="M-2.4 0V-20H2.4V0Z" fill="#8a5a33" />
        <path d="M-19 -30C-12 -34 12 -34 19 -30L18 -25C10 -28 -10 -28 -18 -25Z" fill="#8a5a33" />
        <path d="M-11 -34C-14 -22 -12 -10 0 -9C12 -10 14 -22 11 -34C6 -37 -6 -37 -11 -34Z" fill="#d9b271" />
        <path d="M4 -36C12 -30 12 -14 3 -9.4C12 -10 14 -22 11 -34C9 -35.4 7 -36 4 -36Z" fill="#1a0d2e" opacity={0.2} stroke="none" />
        <circle cx={0} cy={-22} r={6.2} fill="#f5ead2" />
        <circle cx={0} cy={-22} r={3.4} fill="#d8432f" strokeWidth={1} />
        <path d="M-9 -47C-9 -56 9 -56 9 -47C10 -39 5 -35 0 -35C-5 -35 -10 -39 -9 -47Z" fill="#e6c688" />
        <path d="M-5.5 -48l3 3m0 -3l-3 3M2.5 -48l3 3m0 -3l-3 3M-3.5 -40q3.5 -2 7 0" fill="none" />
        <path d="M-3 -53L-6 -59M0 -53.6V-61M3 -53L6 -59" stroke="#c98f35" strokeWidth={2} />
      </g>
    </g>
  );
}

/** A summon on the board. */
export type AllyMark = { n: number; at: Cell; img: string; label: string; /** It does nothing by itself: drawn smaller, without a number. */ object: boolean };

/** A summon, drawn by 1DIFF: a standing token with the icon of the spell that brought it, and its number. */
function Token({ ally, x, y, on, clip }: { ally: AllyMark; x: number; y: number; on: boolean; clip: string }) {
  return (
    <g style={{ transform: `translate(${x}px, ${y}px)` }} className="motion-safe:transition-transform motion-safe:duration-300" role="img" aria-label={ally.object ? ally.label : `${ally.n}. ${ally.label}`}>
      <g transform={ally.object ? "scale(.72)" : undefined}>
      <ellipse cy={1} rx={13} ry={5.5} fill="#000" opacity={0.3} />
      <path d="M-9 -1L-5 -8H5L9 -1C5 3 -5 3 -9 -1Z" fill="#6d4591" stroke="#2a1a12" strokeWidth={1.4} strokeLinejoin="round" />
      <circle cy={-24} r={17} fill="#2a1a12" />
      <image href={ally.img} x={-15} y={-39} width={30} height={30} clipPath={`url(#${clip})`} preserveAspectRatio="xMidYMid slice" />
      <circle cy={-24} r={15.6} fill="none" stroke={on ? "#22c55e" : "#c79be8"} strokeWidth={2.6} />
      {!ally.object && (
        <g transform="translate(13 -12)">
          <circle r={7} fill="#6d4591" stroke="#fff" strokeWidth={1.4} />
          <text y={3.6} textAnchor="middle" fontSize={10} fontWeight={800} fill="#fff">{ally.n}</text>
        </g>
      )}
      </g>
    </g>
  );
}

/** The board: field, colours of the cells, walls, the character in its gear, the dummy, and the last hit. */
export function PoutchBoard({ field, zoom, me, dummy, walls, tint, onCell, onAim, aim, onDummy, carried, land, forecast, traps, allies, who, onAlly, cls, sex, icons, fx, labels }: {
  field: Field;
  /** Drawn wider than a phone, to be moved with a finger: a large map keeps cells one can tap. */
  zoom: boolean;
  me: Cell; dummy: Cell; walls: ReadonlySet<string>; tint: (c: Cell) => Tint | null; onCell: (c: Cell) => void;
  /** The cell under the finger or the mouse, null when it leaves. */
  onAim: (c: Cell | null) => void; aim: Cell | null;
  /** Touching the dummy itself, not only the cell under it, aims at it. */
  onDummy: boolean;
  /** The dummy is on the shoulders of the character. */
  carried: boolean;
  /** Where each would end up after the spell being aimed. */
  land: { me: Cell | null; dummy: Cell | null; others: Cell[] } | null;
  /** What the chosen spell would deal from here, written under the dummy. */
  forecast: string | null;
  traps: TrapMark[];
  allies: AllyMark[];
  /** Who plays: 0 for the character, else a summon. */
  who: number;
  /** Touching a summon, not only the cell under it, chooses it. */
  onAlly: boolean;
  cls: string; sex: "m" | "f"; icons: Partial<Record<SlotId, string>>; fx: Fx | null; labels: { board: string; me: string };
}) {
  const clip = useId();
  const w = (field.wide * W) / 2;
  const h = TOP + ((field.tall - 1) * W) / 4 + W / 4 + 4;
  const frame = useRef<HTMLDivElement>(null);
  // The view follows who plays, with the dummy in sight when both fit.
  const seen = px(allies.find((a) => a.n === who)?.at ?? me).x / w;
  const target = px(dummy).x / w;
  useEffect(() => {
    const f = frame.current;
    if (!f || !zoom) return;
    const both = Math.abs(seen - target) * f.scrollWidth < f.clientWidth * 0.8;
    f.scrollTo({ left: (both ? (seen + target) / 2 : seen) * f.scrollWidth - f.clientWidth / 2, behavior: "smooth" });
  }, [zoom, seen, target, field]);
  const wallCells = [...walls].map((k): Cell => { const [x, y] = k.split(",").map(Number); return { x, y }; });
  const pieces: { c: Cell; kind: "wall" | "me" | "dummy" | "ally"; ally?: AllyMark }[] = [...wallCells.map((c) => ({ c, kind: "wall" as const })), { c: me, kind: "me" as const }, { c: dummy, kind: "dummy" as const }, ...allies.map((a) => ({ c: a.at, kind: "ally" as const, ally: a }))];
  pieces.sort((a, b) => a.c.x + a.c.y - (b.c.x + b.c.y) || Number(a.kind === "dummy") - Number(b.kind === "dummy"));
  const cellOf = (e: PointerEvent<SVGSVGElement>): Cell | null => {
    const m = e.currentTarget.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const d = px(dummy);
    if (onDummy && Math.abs(p.x - d.x) < 19 && p.y < d.y + 6 && p.y > d.y - 60) return dummy;
    // The closest to the front first.
    const hit = onAlly && [...allies].sort((i, j) => px(j.at).y - px(i.at).y).find((i) => { const q = px(i.at); return Math.abs(p.x - q.x) < 17 && p.y < q.y + 4 && p.y > q.y - 41; });
    if (hit) return hit.at;
    return cellAt(p.x - W / 2, p.y - TOP, W, (c) => !!tint(c) && tint(c) !== "blocked", field);
  };
  const a = fx && px(fx.from);
  const b = fx && px(fx.to);
  return (
    <div ref={frame} className={cn(zoom && "overflow-x-auto overscroll-x-contain")}>
    <svg viewBox={`0 0 ${w} ${h}`} style={{ "--wide": `${w * 0.95}px` } as CSSProperties} className={cn("mx-auto block w-full cursor-pointer select-none", field.wide > 20 ? "max-w-[820px]" : "max-w-[680px] lg:max-w-[540px]", zoom ? "touch-manipulation max-sm:w-(--wide) max-sm:max-w-none" : "touch-pan-y")} role="group" aria-label={labels.board}
      onPointerDown={(e) => onAim(cellOf(e))}
      onPointerMove={(e) => onAim(cellOf(e))}
      onPointerLeave={() => onAim(null)}
      onPointerCancel={() => onAim(null)}
      onPointerUp={(e) => {
        const c = e.button === 0 ? cellOf(e) : null;
        if (e.pointerType !== "mouse") onAim(null);
        if (c) onCell(c);
      }}
    >
      <defs>
        <clipPath id={clip}><rect width={w} height={h} /></clipPath>
        <clipPath id={`${clip}t`}><circle cy={-24} r={15} /></clipPath>
      </defs>
      {field.cells.map((c) => {
        const k = key(c);
        const on = tint(c);
        return (
          <polygon key={k} points={diamond(c)} fill={on ? FILL[on] : (c.x + 100) % 2 ? "var(--poutch-a)" : "var(--poutch-b)"} stroke="var(--poutch-line)" strokeWidth={0.7} />
        );
      })}
      <g pointerEvents="none">{traps.map((l) => <TrapMarks key={l.n} trap={l} />)}</g>
      {[{ n: 0, at: me }, ...allies].map((a) => <polygon key={a.n} points={diamond(a.at, 0.86)} fill="none" stroke={a.n === who ? "#22c55e" : a.n ? "#a86fd0" : "#94a3b8"} strokeWidth={2} pointerEvents="none" />)}
      <polygon points={diamond(dummy, 0.86)} fill="none" stroke="#ef4444" strokeWidth={2} pointerEvents="none" />
      {aim && <polygon points={diamond(aim, 0.94)} fill="rgba(255,255,255,.28)" stroke="#fff" strokeWidth={2.4} pointerEvents="none" />}
      {land?.dummy && <polygon points={diamond(land.dummy, 0.8)} fill="rgba(239,68,68,.28)" stroke="#ef4444" strokeWidth={2.4} strokeDasharray="5 4" pointerEvents="none" />}
      {land?.others.map((c) => <polygon key={key(c)} points={diamond(c, 0.8)} fill="rgba(168,111,208,.35)" stroke="#a86fd0" strokeWidth={2.4} strokeDasharray="5 4" pointerEvents="none" />)}
      {land?.me && <polygon points={diamond(land.me, 0.8)} fill="rgba(34,197,94,.28)" stroke="#22c55e" strokeWidth={2.4} strokeDasharray="5 4" pointerEvents="none" />}
      <g pointerEvents="none" clipPath={`url(#${clip})`}>
        {pieces.map(({ c, kind, ally }) => {
          const { x, y } = px(c);
          if (kind === "wall")
            return (
              <g key={`w${key(c)}`} transform={`translate(${x} ${y})`} stroke="#3b3a45" strokeWidth={0.8} strokeLinejoin="round">
                <path d="M-20 0V-16L0 -6V10Z" fill="#77758a" />
                <path d="M20 0V-16L0 -6V10Z" fill="#5d5b70" />
                <path d="M-20 -16L0 -26L20 -16L0 -6Z" fill="#9b99ad" />
              </g>
            );
          if (ally) return <Token key={`a${ally.n}`} ally={ally} x={x} y={y} on={ally.n === who} clip={`${clip}t`} />;
          if (kind === "dummy") return <Dummy key="dummy" x={x} y={carried ? y - 58 : y} hurt={fx?.hit ? fx.id : null} />;
          const toward = fx && !fx.hit ? 0 : fx && b ? Math.sign(b.x - x) * 5 : 0;
          return (
            <g key="me" style={{ transform: `translate(${x - 33}px, ${y - 72}px)` }} className="motion-safe:transition-transform motion-safe:duration-300">
              <g key={fx?.id ?? 0} className={cn(fx && !fx.refused && who === 0 && "poutch-lunge")} style={{ "--lx": `${toward}px` } as CSSProperties}>
                <svg width={68} height={80}>
                  <ClassFigure cls={cls} sex={sex} icons={icons} label={labels.me} className="size-full" />
                </svg>
              </g>
            </g>
          );
        })}
        {forecast && (() => {
          const p = px(dummy);
          const wide = forecast.length * 7.4 + 14;
          return (
            <g transform={`translate(${Math.min(w - wide / 2 - 2, Math.max(wide / 2 + 2, p.x))} ${p.y + 21})`}>
              <rect x={-wide / 2} y={-10} width={wide} height={20} rx={10} fill="#1d1420" opacity={0.88} />
              <text y={4.6} textAnchor="middle" fontSize={13} fontWeight={700} fill="#fff">{forecast}</text>
            </g>
          );
        })()}
        {fx && a && b && (
          <g key={fx.id}>
            {fx.hit && !fx.melee && (
              <circle cx={a.x} cy={a.y - 26} r={6} fill={fx.color} stroke="#fff" strokeWidth={1.5} className="poutch-shot" style={{ "--dx": `${b.x - a.x}px`, "--dy": `${b.y - a.y}px` } as CSSProperties} />
            )}
            {fx.hit && <circle cx={b.x} cy={b.y - 26} r={17} fill="none" stroke={fx.color} strokeWidth={4} className="poutch-burst" />}
            {fx.text && (
              <g className="poutch-number" textAnchor="middle" fill={fx.color} stroke="#fff" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round" fontWeight={800}>
                <text x={Math.min(w - 64, Math.max(64, b.x))} y={Math.max(20, b.y - (fx.hit ? 58 : 16))} fontSize={fx.hit ? 27 : 16}>{fx.text}</text>
                {fx.sub && <text x={Math.min(w - 64, Math.max(64, b.x))} y={Math.max(35, b.y - 43)} fontSize={13}>{fx.sub}</text>}
              </g>
            )}
          </g>
        )}
      </g>
    </svg>
    </div>
  );
}
