"use client";

import { useId, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import type { SlotId } from "../model";
import type { Element } from "../poutch/damage";
import { COLS, FIELD, ROWS, iso, key, type Cell } from "../poutch/grid";
import { ClassFigure } from "./class-figure";

const W = 44;
const TOP = 46; // room above the first row for the characters
export const EL_COLOR: Record<Element, string> = { neutral: "#a7a196", earth: "#b3793f", fire: "#e2552c", water: "#3b97d8", air: "#55ab50" };

/** What the last cast shows on the board. `id` restarts the animation. */
export type Fx = { id: number; from: Cell; to: Cell; color: string; text: string | null; hit: boolean; melee: boolean };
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

/** The training dummy, drawn by 1DIFF: a stuffed sack on a post. */
function Dummy({ x, y, hurt }: { x: number; y: number; hurt: number | null }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="#2a1a12" strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round">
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

/** The board: field, colours of the cells, walls, the character in its gear, the dummy, and the last hit. */
export function PoutchBoard({ me, dummy, walls, tint, onCell, cls, sex, icons, fx, labels }: {
  me: Cell; dummy: Cell; walls: ReadonlySet<string>; tint: (c: Cell) => Tint | null; onCell: (c: Cell) => void;
  cls: string; sex: "m" | "f"; icons: Partial<Record<SlotId, string>>; fx: Fx | null; labels: { board: string; me: string };
}) {
  const clip = useId();
  const w = COLS * W + W / 2;
  const h = TOP + ((ROWS - 1) * W) / 4 + W / 4 + 4;
  const wallCells = FIELD.filter((c) => walls.has(key(c)));
  const pieces: { c: Cell; kind: "wall" | "me" | "dummy" }[] = [...wallCells.map((c) => ({ c, kind: "wall" as const })), { c: me, kind: "me" as const }, { c: dummy, kind: "dummy" as const }];
  pieces.sort((a, b) => a.c.x + a.c.y - (b.c.x + b.c.y));
  const a = fx && px(fx.from);
  const b = fx && px(fx.to);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mx-auto block w-full max-w-[680px] lg:max-w-[540px] touch-manipulation select-none" role="group" aria-label={labels.board}>
      <defs>
        <clipPath id={clip}><rect width={w} height={h} /></clipPath>
      </defs>
      {FIELD.map((c) => {
        const k = key(c);
        const on = tint(c);
        return (
          <polygon key={k} points={diamond(c)} fill={on ? FILL[on] : (c.x + 100) % 2 ? "var(--poutch-a)" : "var(--poutch-b)"} stroke="var(--poutch-line)" strokeWidth={0.7} onClick={() => onCell(c)} className="cursor-pointer" />
        );
      })}
      <polygon points={diamond(me, 0.86)} fill="none" stroke="#22c55e" strokeWidth={2} pointerEvents="none" />
      <polygon points={diamond(dummy, 0.86)} fill="none" stroke="#ef4444" strokeWidth={2} pointerEvents="none" />
      <g pointerEvents="none" clipPath={`url(#${clip})`}>
        {pieces.map(({ c, kind }) => {
          const { x, y } = px(c);
          if (kind === "wall")
            return (
              <g key={`w${key(c)}`} transform={`translate(${x} ${y})`} stroke="#3b3a45" strokeWidth={0.8} strokeLinejoin="round">
                <path d="M-20 0V-16L0 -6V10Z" fill="#77758a" />
                <path d="M20 0V-16L0 -6V10Z" fill="#5d5b70" />
                <path d="M-20 -16L0 -26L20 -16L0 -6Z" fill="#9b99ad" />
              </g>
            );
          if (kind === "dummy") return <Dummy key="dummy" x={x} y={y} hurt={fx?.hit ? fx.id : null} />;
          const toward = fx && !fx.hit ? 0 : fx && b ? Math.sign(b.x - x) * 5 : 0;
          return (
            <g key="me" style={{ transform: `translate(${x - 33}px, ${y - 72}px)` }} className="motion-safe:transition-transform motion-safe:duration-300">
              <g key={fx?.id ?? 0} className={cn(fx && "poutch-lunge")} style={{ "--lx": `${toward}px` } as CSSProperties}>
                <svg width={68} height={80}>
                  <ClassFigure cls={cls} sex={sex} icons={icons} label={labels.me} className="size-full" />
                </svg>
              </g>
            </g>
          );
        })}
        {fx && a && b && (
          <g key={fx.id}>
            {fx.hit && !fx.melee && (
              <circle cx={a.x} cy={a.y - 26} r={6} fill={fx.color} stroke="#fff" strokeWidth={1.5} className="poutch-shot" style={{ "--dx": `${b.x - a.x}px`, "--dy": `${b.y - a.y}px` } as CSSProperties} />
            )}
            {fx.hit && <circle cx={b.x} cy={b.y - 26} r={17} fill="none" stroke={fx.color} strokeWidth={4} className="poutch-burst" />}
            {fx.text && (
              <text x={Math.min(w - 44, Math.max(44, b.x))} y={b.y - 58} textAnchor="middle" fontSize={19} fontWeight={800} fill={fx.color} stroke="#fff" strokeWidth={4} paintOrder="stroke" strokeLinejoin="round" className="poutch-number">{fx.text}</text>
            )}
          </g>
        )}
      </g>
    </svg>
  );
}
