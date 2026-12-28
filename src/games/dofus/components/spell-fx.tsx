import type { CSSProperties } from "react";
import type { Element } from "../poutch/damage";

export type FxKind = "hit" | "bonus" | "summon" | "trap";
type P = { x: number; y: number };
const style = (o: Record<string, string | number>) => o as CSSProperties;

/** What flies off at the point of impact, by element. Drawn by 1DIFF, around (0, 0). */
const BIT: Record<Element, string> = {
  earth: "M-5 2L-3 -4L3 -5L6 1L2 5Z",
  fire: "M0 -8C6 -2 5 5 0 6C-5 5 -6 0 -2 -3C-2 -5 -1 -6 0 -8Z",
  water: "M0 -7C4 -1 5 1 4 3.5C3 6 -3 6 -4 3.5C-5 1 -4 -1 0 -7Z",
  air: "M-9 2Q0 -7 9 0Q1 -3 -9 2Z",
  neutral: "M0 -7L1.6 -1.6L7 0L1.6 1.6L0 7L-1.6 1.6L-7 0L-1.6 -1.6Z",
};
const LIGHTER: Record<Element, string> = { earth: "#d9b98a", fire: "#ffd27a", water: "#c3ecff", air: "#d6ffe6", neutral: "#ffffff" };

function Impact({ el, color, at }: { el: Element; color: string; at: P }) {
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      <ellipse cy={26} rx={30} ry={13} fill="none" stroke={color} strokeWidth={4} className="fx-ring" />
      <circle r={26} fill={color} className="fx-flash" />
      <circle r={13} fill={LIGHTER[el]} className="fx-flash" />
      {el === "air" && [0, 1, 2].map((i) => <path key={i} d={`M${-24 + i * 5} ${10 - i * 12}Q0 ${-4 - i * 12} ${24 - i * 5} ${8 - i * 12}`} fill="none" stroke={i % 2 ? "#fff" : color} strokeWidth={3} strokeLinecap="round" className="fx-swirl" />)}
      {el === "earth" && <path d="M-26 27L-12 24L-4 30L8 23L26 28M-4 30L-8 36M8 23L14 18" fill="none" stroke="#3a2a22" strokeWidth={2.4} className="fx-flash" />}
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5 + 0.3;
        const far = 26 + ((i * 7) % 4) * 7;
        // Flames rise, stones and drops fall back.
        const drop = el === "fire" ? -26 : el === "air" ? -6 : 22;
        return <g key={i} className="fx-bit" style={style({ "--bx": `${Math.cos(a) * far}px`, "--by": `${Math.sin(a) * far * 0.7 - 8}px`, "--bz": `${Math.sin(a) * far * 0.7 - 8 + drop}px`, "--br": `${(i % 2 ? 1 : -1) * 160}deg` })}><path d={BIT[el]} fill={i % 3 ? color : LIGHTER[el]} stroke="#24160f" strokeOpacity={0.35} strokeWidth={0.8} /></g>;
      })}
    </g>
  );
}

/** A spell in flight, then where it lands. `melee`: nothing flies. */
export function SpellFx({ from, to, el, color, kind, hit, melee }: { from: P; to: P; el: Element; color: string; kind: FxKind; hit: boolean; melee: boolean }) {
  const chest = { x: to.x, y: to.y - 26 };
  if (kind === "hit")
    return (
      <>
        {!melee && (
          <g className="fx-fly" style={style({ "--dx": `${to.x - from.x}px`, "--dy": `${to.y - from.y}px` })}>
            <g className="fx-arc">
              <circle cx={from.x} cy={from.y - 28} r={12} fill={color} opacity={0.35} />
              <circle cx={from.x} cy={from.y - 28} r={7.5} fill={color} stroke="#fff" strokeWidth={1.4} />
              <circle cx={from.x} cy={from.y - 28} r={3.4} fill={LIGHTER[el]} />
            </g>
          </g>
        )}
        {hit && <Impact el={el} color={color} at={chest} />}
      </>
    );
  return (
    <g transform={`translate(${to.x} ${to.y})`}>
      <ellipse rx={22} ry={11} fill="none" stroke={color} strokeWidth={3.5} className="fx-ring" />
      {kind === "bonus" && [-15, -5, 6, 16].map((x, i) => <g key={x} className="fx-rise" style={style({ animationDelay: `${i * 0.07}s` })}><path d={`M${x} ${-8 - (i % 2) * 8}v10m-5 -5h10`} stroke={color} strokeWidth={3.4} strokeLinecap="round" /></g>)}
      {kind === "summon" && Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <g key={i} className="fx-bit" style={style({ "--bx": `${Math.cos(a) * 26}px`, "--by": `${Math.sin(a) * 14 - 16}px`, "--bz": `${Math.sin(a) * 14 - 30}px`, "--br": "0deg" })}><circle cy={-10} r={6.5} fill={i % 2 ? color : "#e8d6f5"} /></g>; })}
    </g>
  );
}
