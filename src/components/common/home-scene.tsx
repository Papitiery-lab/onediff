import { GameGlyph } from "./game-tile";

/**
 * The picture of a game tile on the home (Martin, 07/12: "tout en illustrations pixel", the same recipe for
 * every game): a sky that goes from the game's colour to chocolate, a dot grid, three square sparks, pixel
 * hills in silhouette, and the game's big pictogram with a hard shadow. No official art, no remote image.
 */
export type Scene = { game: string; top: string; mid: string };

/** The same hills every time for a game: a small seeded walk, snapped to the pixel grid. */
function hills(seed: number, w = 400, h = 70, step = 26) {
  let s = seed;
  const next = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  let y = h * 0.5;
  const out: { x: number; y: number }[] = [];
  for (let x = 0; x < w; x += step) {
    y = Math.max(h * 0.25, Math.min(h * 0.8, y + (Math.floor(next() * 3) - 1) * 10));
    out.push({ x, y });
  }
  return { w, h, step, out };
}

export function HomeScene({ scene, seed }: { scene: Scene; seed: number }) {
  const { w, h, step, out } = hills(seed);
  return (
    <>
      <span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(180deg, ${scene.top}, ${scene.mid} 58%, #2b160c)` }} />
      <span
        aria-hidden
        className="absolute inset-0 opacity-[0.12]"
        style={{ backgroundImage: "radial-gradient(#fff 1.2px, transparent 1.4px)", backgroundSize: "22px 22px" }}
      />
      <span aria-hidden className="absolute size-2 bg-white" style={{ left: "12%", top: "20%" }} />
      <span aria-hidden className="absolute size-2 bg-[#14c4b4]" style={{ left: "38%", top: "34%" }} />
      <span aria-hidden className="absolute size-2 bg-[#ff2f7d]" style={{ left: "55%", top: "14%" }} />
      <GameGlyph game={scene.game} className="absolute top-[10%] right-[8%] w-[26%] max-w-[190px] sm:top-[13%] sm:right-[9%] sm:w-[34%] drop-shadow-[0_8px_0_rgb(0_0_0/0.25)] transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none" />
      <svg aria-hidden viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" shapeRendering="crispEdges" className="absolute inset-x-0 bottom-0 h-[70px] w-full">
        {out.map((r) => (
          <rect key={r.x} x={r.x} y={h - r.y} width={step} height={r.y + 2} fill="#2b160c" />
        ))}
      </svg>
    </>
  );
}
