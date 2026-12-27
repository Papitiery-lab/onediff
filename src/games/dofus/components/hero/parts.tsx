import type { ReactNode } from "react";

/** Three colours taken from an item's picture: main, dark, light. */
export type Tint = readonly [main: string, dark: string, light: string];
export const INK = "#24121f";
/** A colour made lighter (by > 0) or darker (by < 0). */
export function shift(hex: string, by: number): string {
  const n = parseInt(hex.slice(1), 16);
  const to = by > 0 ? 255 : 0;
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * Math.abs(by)));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
/** The light, from the top left: laid over every shape. Same content in every drawing, so a shared id is safe. */
export const Gloss = () => (
  <defs>
    <linearGradient id="hero-gloss" x1="0" y1="0" x2=".7" y2="1">
      <stop offset="0" stopColor="#fff" stopOpacity=".24" />
      <stop offset=".45" stopColor="#fff" stopOpacity="0" />
      <stop offset="1" stopColor="#1a0818" stopOpacity=".34" />
    </linearGradient>
  </defs>
);
/** The light over a shape already filled. */
export const Lit = ({ d }: { d: string }) => <path d={d} fill="url(#hero-gloss)" />;
/** A shape with its light and its outline. */
export const P = ({ d, c, w }: { d: string; c: string; w?: number }) => (
  <>
    <path d={d} fill={c} />
    <path d={d} fill="url(#hero-gloss)" stroke={INK} strokeWidth={w} />
  </>
);
/** A line, or several. */
export const L = ({ d, c = INK, w = 3, o }: { d: string; c?: string; w?: number; o?: number }) => <path d={d} stroke={c} strokeWidth={w} opacity={o} />;
/** A flat patch of colour, without outline. */
export const F = ({ d, c, o }: { d: string; c: string; o?: number }) => <path d={d} fill={c} opacity={o} />;
export const Dot = ({ x, y, r, c, ink = true }: { x: number; y: number; r: number; c: string; ink?: boolean }) => <circle cx={x} cy={y} r={r} fill={c} stroke={ink ? INK : "none"} />;
/** A soft light behind something magic. */
export const Glow = ({ x, y, r, c }: { x: number; y: number; r: number; c: string }) => (
  <>
    <circle cx={x} cy={y} r={r} fill={c} opacity={0.16} />
    <circle cx={x} cy={y} r={r * 0.7} fill={c} opacity={0.2} />
  </>
);

const CAPE = "M150 198C130 236 112 292 92 344C82 370 68 390 50 404C76 408 96 402 112 390C116 404 114 416 108 428C138 424 160 408 176 388C190 404 206 414 226 418C224 406 226 396 230 388C252 404 284 410 318 398C296 384 288 360 282 332C274 290 264 236 250 198Z";
/** A cape caught by the wind, in the colours of the worn one: a flat picture could not follow the pose. */
export function Cape({ tint: [main, dark, light], id }: { tint: Tint; id: string }): ReactNode {
  return (
    <g>
      <clipPath id={`${id}-cape`}><path d={CAPE} /></clipPath>
      <P d={CAPE} c={main} />
      <g clipPath={`url(#${id}-cape)`}>
        <F d="M130 190H272L286 260C250 300 150 300 112 262Z" c="#160a1c" o={0.32} />
        <F d="M150 210C140 270 128 330 100 400L128 408C150 350 160 280 166 210ZM238 210C244 280 256 340 300 410L330 400C290 350 272 280 256 210Z" c={dark} o={0.5} />
        <L d="M50 404C76 408 96 402 112 390C116 404 114 416 108 428C138 424 160 408 176 388C190 404 206 414 226 418C224 406 226 396 230 388C252 404 284 410 318 398" c={light} w={13} />
        <L d="M130 250C120 290 106 336 84 380M268 260C276 310 284 350 304 384" c={light} o={0.45} />
      </g>
      <L d={CAPE} w={3.2} />
    </g>
  );
}
