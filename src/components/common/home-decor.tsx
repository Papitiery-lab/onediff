/**
 * The home's touch of 1DIFF identity (Martin, 06/12: « trop sobre », mockup « Accueil plus identitaire »):
 * small pixel "1"s of the logo (its three see-through layers) and pixel sparkles scattered on both sides
 * of the hero. They float gently, stand still with reduced motion, and only two stay on phones.
 * Its parent needs `relative isolate`. Decorative.
 */
const ONE = "M0 0h52v26h-52zM-26 26h78v26h-78zM-52 52h104v26h-104zM0 78h52v26h-52zM0 104h52v26h-52zM0 130h52v26h-52zM0 156h52v26h-52zM-52 182h156v26h-156z";
const LAYERS: [number, string][] = [
  [24, "#ff2f7d"],
  [12, "#c8401c"],
  [0, "#f6b52a"],
];
// A pixel cross: one square in the middle, one on each side.
const SPARK = "M2 0h2v2h-2zM0 2h6v2h-6zM2 4h2v2h-2z";

/** `phone`: kept on phones, at this place (x, y) beside the logo. */
type Piece = { kind: "one" | "spark"; size: number; opacity?: number; rotate: number; x: string; y: string; color?: string; phone?: [string, string]; delay: number };

// x: from the centre of the page; the hero is 980 px wide, the pieces stay beside it on large screens.
const PIECES: Piece[] = [
  { kind: "one", size: 90, opacity: 0.55, rotate: -10, x: "calc(50% - 560px)", y: "34px", delay: 0 },
  { kind: "one", size: 46, opacity: 0.4, rotate: 12, x: "calc(50% - 575px)", y: "290px", delay: 1.6, phone: ["6%", "40px"] },
  { kind: "one", size: 30, opacity: 0.3, rotate: -6, x: "calc(50% - 300px)", y: "8px", delay: 3.1 },
  { kind: "one", size: 70, opacity: 0.45, rotate: 8, x: "calc(50% + 450px)", y: "60px", delay: 0.8 },
  { kind: "one", size: 36, opacity: 0.35, rotate: -14, x: "calc(50% + 330px)", y: "270px", delay: 2.4 },
  { kind: "spark", size: 18, rotate: 0, x: "calc(50% - 470px)", y: "180px", color: "#14c4b4", delay: 0.4 },
  { kind: "spark", size: 12, rotate: 0, x: "calc(50% - 250px)", y: "140px", color: "#ff2f7d", delay: 2 },
  { kind: "spark", size: 14, rotate: 0, x: "calc(50% + 280px)", y: "22px", color: "#f6b52a", delay: 1.2, phone: ["88%", "120px"] },
  { kind: "spark", size: 20, rotate: 0, x: "calc(50% + 540px)", y: "230px", color: "#ff2f7d", delay: 3.4 },
  { kind: "spark", size: 12, rotate: 0, x: "calc(50% + 390px)", y: "170px", color: "#14c4b4", delay: 2.8 },
];

/** `sides`: for pages with full-width content (the game pages): only on wide screens, where the pieces stay beside the content. */
export function HomeDecor({ sides = false }: { sides?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-[calc(50%-50vw)] -top-6 -z-10 h-[440px] overflow-hidden">
      {PIECES.map((p, i) => (
        <span
          key={i}
          className={`home-deco absolute ${sides ? "max-[1199px]:hidden" : p.phone ? "" : "max-sm:hidden"}`}
          style={
            {
              "--x": p.x,
              "--y": p.y,
              "--xp": p.phone?.[0],
              "--yp": p.phone?.[1],
              rotate: `${p.rotate}deg`,
              "--o": p.opacity ?? 0.9,
              "--delay": `-${p.delay}s`,
            } as React.CSSProperties
          }
        >
          {p.kind === "one" ? (
            <svg viewBox="-56 -4 184 236" shapeRendering="crispEdges" style={{ height: p.size, width: "auto" }}>
              {LAYERS.map(([d, fill]) => (
                <path key={fill} d={ONE} transform={`translate(${d} ${d})`} fill={fill} opacity={0.75} />
              ))}
            </svg>
          ) : (
            <svg viewBox="0 0 6 6" shapeRendering="crispEdges" style={{ height: p.size, width: p.size }}>
              <path d={SPARK} fill={p.color} />
            </svg>
          )}
        </span>
      ))}
    </div>
  );
}

/** The pink sticker of the logo with its "1", small, as on the 1DIFF sticker. */
export function OneSticker({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 60 60" shapeRendering="crispEdges" className={className}>
      <rect x="4" y="4" width="56" height="56" rx="10" fill="#c8401c" />
      <rect x="0" y="0" width="56" height="56" rx="10" fill="#f7e8c8" />
      <rect x="3" y="3" width="50" height="50" rx="8" fill="#ff2f7d" />
      <g transform="translate(16 11) scale(0.17)">
        <path d={ONE} transform="translate(64 14)" fill="#2b160c" />
        <path d={ONE} transform="translate(58 8)" fill="#f6b52a" />
        <path d={ONE} transform="translate(52 2)" fill="#ff8f1f" />
      </g>
    </svg>
  );
}

/** A tiny pixel "1" for badges and pills. */
export function MiniOne({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="-52 0 156 208" shapeRendering="crispEdges" className={className}>
      <path d={ONE} fill="currentColor" />
    </svg>
  );
}
