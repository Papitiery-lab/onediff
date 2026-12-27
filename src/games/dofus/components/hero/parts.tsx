import type { Tint } from "./types";

export const INK = "#24121f";
/** A colour made lighter (by > 0) or darker (by < 0). */
export function shift(hex: string, by: number): string {
  const n = parseInt(hex.slice(1), 16);
  const to = by > 0 ? 255 : 0;
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * Math.abs(by)));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** A cape caught by the wind, in the colours of the worn one. */
export function Cape({ tint, id }: { tint?: Tint; id: string }) {
  if (!tint) return null;
  const [main, dark, light] = tint;
  const d = "M150 198C130 236 112 292 92 344C82 370 68 390 50 404C76 408 96 402 112 390C116 404 114 416 108 428C138 424 160 408 176 388C190 404 206 414 226 418C224 406 226 396 230 388C252 404 284 410 318 398C296 384 288 360 282 332C274 290 264 236 250 198Z";
  return (
    <g>
      <defs>
        <clipPath id={`${id}-cape`}><path d={d} /></clipPath>
        <linearGradient id={`${id}-capeg`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={shift(main, -0.35)} /><stop offset=".6" stopColor={main} /><stop offset="1" stopColor={shift(main, 0.1)} /></linearGradient>
      </defs>
      <path d={d} fill={`url(#${id}-capeg)`} stroke={INK} />
      <g clipPath={`url(#${id}-cape)`}>
        <path d="M150 210C140 270 128 330 100 400L128 408C150 350 160 280 166 210ZM238 210C244 280 256 340 300 410L330 400C290 350 272 280 256 210Z" fill={dark} opacity={0.45} />
        <path d="M50 404C76 408 96 402 112 390C116 404 114 416 108 428C138 424 160 408 176 388C190 404 206 414 226 418C224 406 226 396 230 388C252 404 284 410 318 398" stroke={light} strokeWidth={13} fill="none" />
        <path d="M130 250C120 290 106 336 84 380M268 260C276 310 284 350 304 384" stroke={light} strokeWidth={3} opacity={0.45} fill="none" />
      </g>
      <path d={d} stroke={INK} />
    </g>
  );
}

/** Both boots, in the colours of the worn pair (or the class' foot wraps when `bare`). */
export function Boots({ tint, bare }: { tint: Tint; bare?: boolean }) {
  const [main, dark, light] = tint;
  const top = bare ? 410 : 384;
  return (
    <g>
      <path d={`M${bare ? 134 : 130} ${top}L${bare ? 170 : 178} ${top + 5}C174 424 174 434 172 446C160 456 124 458 104 452C98 442 108 432 126 426C130 416 ${bare ? 134 : 130} ${top + 12} ${bare ? 134 : 130} ${top}Z`} fill={main} stroke={INK} />
      <path d={`M${bare ? 232 : 224} ${top + 5}L${bare ? 268 : 272} ${top}C274 414 276 422 282 426C300 432 310 442 304 452C284 458 248 456 236 446C234 434 230 420 ${bare ? 232 : 224} ${top + 5}Z`} fill={main} stroke={INK} />
      <path d="M104 452C98 444 104 436 114 431C120 440 146 444 173 440L172 446C160 456 124 458 104 452ZM304 452C310 444 304 436 294 431C288 440 262 444 235 440L236 446C248 456 284 458 304 452Z" fill={dark} />
      {!bare && (
        <>
          <path d="M126 380L181 387L178 401L126 394ZM221 387L275 380L276 394L224 401Z" fill={light} stroke={INK} />
          <path d="M132 410L174 414M230 414L274 409" stroke={dark} strokeWidth={5} />
        </>
      )}
    </g>
  );
}
