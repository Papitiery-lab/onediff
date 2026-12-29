import type { JSX } from "react";

/* Shared pieces of the drawings of summons and traps: one dark outline, flat colours, feet on y = 0 (a figure is about 40 units tall). */
export const LINE = "#2a1a12";
export const S = { stroke: LINE, strokeWidth: 1.3, strokeLinejoin: "round", strokeLinecap: "round" } as const;
export type Fig = () => JSX.Element;
export const Shadow = ({ rx = 12 }: { rx?: number }) => <ellipse cy={0.5} rx={rx} ry={rx * 0.42} fill="#000" opacity={0.3} stroke="none" />;
export const Eye = ({ x, y, r = 2.1 }: { x: number; y: number; r?: number }) => <g stroke="none"><circle cx={x} cy={y} r={r} fill="#fff" /><circle cx={x + 0.4} cy={y + 0.3} r={r * 0.5} fill={LINE} /></g>;
/** A closed, smiling eye. */
export const Happy = ({ x, y, w = 2.6 }: { x: number; y: number; w?: number }) => <path d={`M${x - w} ${y}Q${x} ${y - w * 1.1} ${x + w} ${y}`} fill="none" strokeWidth={1.4} />;
/** Angry brows over two eyes at `y`. */
export const Brows = ({ y, gap = 4.6, w = 3 }: { y: number; gap?: number; w?: number }) => <path d={`M${-gap - w} ${y - 3.2}L${-gap + w} ${y - 1.4}M${gap + w} ${y - 3.2}L${gap - w} ${y - 1.4}`} fill="none" strokeWidth={1.5} />;
const CROSS = { stroke: "#6b4326", strokeWidth: 1.1, fill: "none" } as const;
export const Cross = ({ x, y, r = 1.7 }: { x: number; y: number; r?: number }) => <path d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`} {...CROSS} />;
export const Dash = ({ d, color = "#6b4326" }: { d: string; color?: string }) => <path d={d} {...CROSS} stroke={color} strokeDasharray="1.6 1.4" />;
/** A wheel of small teeth along a path of the outline. */
export const Fangs = ({ x, y, n = 3, s = 1.6 }: { x: number; y: number; n?: number; s?: number }) => <g fill="#f6efd8" strokeWidth={0.8}>{Array.from({ length: n }, (_, i) => <path key={i} d={`M${x + i * s * 2 - ((n - 1) * s)} ${y}l${s} ${s * 1.8}l${s} ${-s * 1.8}Z`} />)}</g>;
/** A spark at the end of a fuse. */
export const Spark = ({ x, y }: { x: number; y: number }) => <g stroke="none"><circle cx={x} cy={y} r={2.2} fill="#ffd34d" /><path d={`M${x} ${y - 5}V${y + 5}M${x - 5} ${y}H${x + 5}`} stroke="#ffb02e" strokeWidth={1.2} /></g>;
/** A living object: eyes and a mouth at the given spot, so a bag or a spade looks alive. */
export const Face = ({ x, y, mad = false, tongue = false }: { x: number; y: number; mad?: boolean; tongue?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <Eye x={-3} y={0} r={2} /><Eye x={3} y={0} r={2} />
    {mad && <Brows y={0} gap={3} w={2.4} />}
    <path d="M-2.6 4.6Q0 6.8 2.6 4.6" fill="none" strokeWidth={1.3} />
    {tongue && <path d="M-0.8 5.6V8.2H0.8V5.6" fill="#e8688a" strokeWidth={0.9} />}
  </g>
);
