import { memo } from "react";
import { iso, key, type Cell, type Field } from "../poutch/grid";

/** Width of a cell on the board, and room above the first row for the characters. */
export const W = 44;
export const TOP = 46;

export const px = (c: Cell) => { const p = iso(c, W); return { x: p.x + W / 2, y: p.y + TOP }; };
export const diamond = (c: Cell, s = 1) => {
  const { x, y } = px(c);
  return `${x},${y - (W / 4) * s} ${x + (W / 2) * s},${y} ${x},${y + (W / 4) * s} ${x - (W / 2) * s},${y}`;
};
export const parse = (k: string): Cell => { const [x, y] = k.split(",").map(Number); return { x, y }; };
/** The size of a field once drawn. */
export const sizeOf = (f: Field) => ({ w: (f.wide * W) / 2, h: TOP + ((f.tall - 1) * W) / 4 + W / 4 + 4 });

const mod = (n: number, m: number) => ((n % m) + m) % m;
const top = (c: Cell) => { const { x, y } = px(c); return `M${x} ${y - 11}l22 11l-22 11l-22 -11z`; };
const LIGHT = ["#d2b68b", "#ccb084", "#d6bb92", "#cfb387"];
const DARK = ["#bd9f74", "#b7996f", "#c0a37a", "#ba9c72"];
const FAR = 1400;

/** One stretch of the public, repeated along the stands: five rows of nine. */
const CROWD = [0, 1, 2, 3, 4].flatMap((row) => Array.from({ length: 9 }, (_, i) => {
  const h = (i * 7 + row * 11) % 9;
  return { key: `${row}.${i}`, x: 9 + i * 17.5, y: 128 - row * 30 - (h % 3) * 2, row, arm: h % 5 === 0, gone: h === 4, coat: ["#6d4a4f", "#59465f", "#7a5a44", "#4d5563", "#73484a", "#5e5a48", "#6a4f66", "#80614a", "#4c4a5a"][h], face: ["#a97f66", "#c49a7a", "#8a6450"][h % 3] };
}).filter((p) => !p.gone));

/** One of the two walls that meet behind the arena, with its stands. Drawn flat, then slanted along the rows of cells. */
function Side({ x, y, side, crowd }: { x: number; y: number; side: 1 | -1; crowd: string }) {
  const [wall, rim, pillar, stand] = side > 0 ? ["#6a4c3b", "#a07a5a", "#8b674c", "#2a1a22"] : ["#7d5b45", "#b98f69", "#a27a58", "#33202a"];
  return (
    <g transform={`matrix(${side} .5 0 1 ${x} ${y})`}>
      <rect y={-700} width={FAR} height={610} fill={stand} />
      <rect y={-252} width={FAR} height={150} fill={`url(#${crowd})`} />
      <rect y={-94} width={FAR} height={96} fill={wall} />
      <path d={`M0 -66H${FAR}M0 -40H${FAR}M0 -14H${FAR}`} stroke="#000" strokeOpacity={0.16} strokeWidth={1.4} />
      <rect y={-102} width={FAR} height={11} fill={rim} />
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i} transform={`translate(${46 + i * 118} 0)`}>
          {i % 2 ? (
            <>
              <path d="M-16 -88H16V-34L0 -22L-16 -34Z" fill={i % 4 === 1 ? "#e2552c" : "#2b5fb0"} stroke="#24160f" strokeWidth={1.4} />
              <path d="M0 -76L9 -60L0 -44L-9 -60Z" fill="#ffd98a" />
              <path d="M-19 -89H19" stroke="#ffd98a" strokeWidth={3} />
            </>
          ) : (
            <>
              <path d="M-22 2V-42Q0 -76 22 -42V2Z" fill="#1c1016" stroke={rim} strokeWidth={4} />
              <path d="M-11 2V-52M0 2V-58M11 2V-52M-20 -22H20" stroke="#5b4a48" strokeWidth={2.6} fill="none" />
            </>
          )}
          <rect x={52} y={-96} width={14} height={98} fill={pillar} />
        </g>
      ))}
    </g>
  );
}

function Torch({ x, y, glow }: { x: number; y: number; glow: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="#24160f" strokeWidth={1.6}>
      <circle cy={-44} r={120} fill={`url(#${glow})`} stroke="none" />
      <ellipse cy={2} rx={17} ry={7} fill="#000" opacity={0.4} stroke="none" />
      <path d="M-13 0L-9 -32H9L13 0Q0 7 -13 0Z" fill="#6d5140" />
      <path d="M-18 -42H18L11 -29H-11Z" fill="#b98f4e" />
      <g className="arena-flame" stroke="none">
        <path d="M0 -80C17 -62 15 -44 0 -41C-15 -44 -16 -56 -6 -66C-4 -72 -1 -75 0 -80Z" fill="#ff8b2a" />
        <path d="M1 -66C9 -56 8 -45 0 -43C-8 -45 -7 -53 -2 -58Z" fill="#ffe08a" />
      </g>
    </g>
  );
}

/** Everything of the arena that does not change during a fight, drawn by 1DIFF: ground, stands, torches and floor. */
export const ArenaDecor = memo(function ArenaDecor({ field, walls, id }: { field: Field; walls: ReadonlySet<string>; id: string }) {
  const { w, h } = sizeOf(field);
  const cells = [...field.cells, ...[...walls].filter((k) => !field.on.has(k)).map(parse)];
  const solid = new Set(cells.map(key));
  const shades = new Map<string, string>();
  let left = "", right = "", leftFoot = "", rightFoot = "", cracks = "";
  for (const c of cells) {
    const { x, y } = px(c);
    const n = mod(c.x * 7 + c.y * 13, 4);
    const color = (mod(c.x, 2) ? LIGHT : DARK)[n];
    shades.set(color, (shades.get(color) ?? "") + top(c));
    if (n === 2 && mod(c.y, 3) === 0) cracks += `M${x - 7} ${y + 1}l5 -2l4 3l6 -3`;
    if (!solid.has(`${c.x},${c.y + 1}`)) { left += `M${x - 22} ${y}l22 11v15l-22 -11z`; leftFoot += `M${x - 22} ${y + 15}l22 11v5l-22 -11z`; }
    if (!solid.has(`${c.x + 1},${c.y}`)) { right += `M${x + 22} ${y}l-22 11v15l22 -11z`; rightFoot += `M${x + 22} ${y + 15}l-22 11v5l22 -11z`; }
  }
  // The walls meet behind the middle, just far enough not to touch the floor.
  const mid = w / 2;
  const back = Math.min(...cells.map((c) => { const p = px(c); return p.y - 11 - (Math.abs(p.x - mid) + 22) / 2; })) - 26;
  return (
    <g pointerEvents="none">
      <defs>
        <pattern id={`${id}g`} width={88} height={44} y={TOP + 17} patternUnits="userSpaceOnUse">
          <rect width={88} height={44} fill="#47332e" />
          <path d="M22 0l22 11l-22 11l-22 -11zM66 22l22 11l-22 11l-22 -11z" fill="#4e3932" />
          <path d="M66 0l22 11l-22 11l-22 -11z" fill="#432f2b" />
          <path d="M0 11L22 0L66 22L88 11M0 11L66 44M88 11L22 44M0 33L66 0L88 11M0 33L22 44M88 33L66 44M88 33L22 0" fill="none" stroke="#35241f" strokeWidth={1} />
        </pattern>
        <pattern id={`${id}c`} width={157.5} height={150} y={-252} patternUnits="userSpaceOnUse">
          {[0, 1, 2, 3, 4].map((r) => <rect key={r} y={140 - r * 30} width={158} height={9} fill="#53383f" />)}
          {CROWD.map((p) => (
            <g key={p.key} opacity={0.95 - p.row * 0.13}>
              <path d={`M${p.x - 7} ${p.y + 12}Q${p.x} ${p.y - 4} ${p.x + 7} ${p.y + 12}Z`} fill={p.coat} />
              <circle cx={p.x} cy={p.y - 3} r={4.4} fill={p.face} />
              {p.arm && <path d={`M${p.x + 5} ${p.y + 5}L${p.x + 10} ${p.y - 9}`} stroke={p.coat} strokeWidth={3} strokeLinecap="round" />}
            </g>
          ))}
        </pattern>
        <radialGradient id={`${id}f`}><stop offset="0" stopColor="#ffb347" stopOpacity=".55" /><stop offset="1" stopColor="#ff7a1a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x={mid - 2 * FAR} y={-FAR} width={4 * FAR} height={3 * FAR} fill={`url(#${id}g)`} />
      <Side x={mid} y={back} side={-1} crowd={`${id}c`} />
      <Side x={mid} y={back} side={1} crowd={`${id}c`} />
      <path d={left} fill="#80603f" /><path d={leftFoot} fill="#3b281d" />
      <path d={right} fill="#5d452f" /><path d={rightFoot} fill="#2a1b15" />
      {[...shades].map(([color, d]) => <path key={color} d={d} fill={color} stroke="#8c6f4d" strokeWidth={0.8} />)}
      <path d={cracks} fill="none" stroke="#94764f" strokeWidth={0.9} opacity={0.7} />
      <Torch x={-44} y={TOP + h * 0.3} glow={`${id}f`} /><Torch x={w + 44} y={TOP + h * 0.3} glow={`${id}f`} />
      <Torch x={-34} y={h + 6} glow={`${id}f`} /><Torch x={w + 34} y={h + 6} glow={`${id}f`} />
    </g>
  );
});

/** An obstacle: a carved block of stone, low enough to see who stands behind. */
export function Block({ c }: { c: Cell }) {
  const { x, y } = px(c);
  return (
    <g transform={`translate(${x} ${y})`} stroke="#3a2a22" strokeWidth={1} strokeLinejoin="round">
      <path d="M-22 0V-20L0 -9V11Z" fill="#8f7f78" />
      <path d="M22 0V-20L0 -9V11Z" fill="#6b5d5a" />
      <path d="M-22 -20L0 -31L22 -20L0 -9Z" fill="#c3b2a4" />
      <path d="M-11 -20L0 -25.5L11 -20L0 -14.5Z" fill="#a39184" stroke="#7a695f" />
    </g>
  );
}
