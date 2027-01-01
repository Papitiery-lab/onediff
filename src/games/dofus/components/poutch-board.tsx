"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ChessPawn as PawnIcon, Maximize2, ZoomIn } from "lucide-react";
import { barLifts } from "./bar-lifts";
import { cn } from "@/lib/utils";
import type { SlotId } from "../model";
import type { Element } from "../poutch/damage";
import { clampView, closeView, groupView, keepIn, wholeView, worldAt, zoomAt, type Box, type View } from "../poutch/camera";
import { cellAt, dist, key, type Cell, type Field } from "../poutch/grid";
import { ArenaDecor, Block, diamond, parse, px, sizeOf, TOP, W } from "./arena-decor";
import { dummyArt } from "../ankama-art";
import { ClassFigure } from "./class-figure";
import { CreatureFigure, hasCreatureArt, TrapFigure, type TrapArt } from "./creature-art";
import type { Badge } from "./state-badges";
import { StatIcon } from "./stat-icon";
import { LanceFigure } from "./lance-ui";
import { SpellFx, type FxKind } from "./spell-fx";

/** What the last cast shows on the board. `id` restarts the animation. */
export type Fx = { id: number; from: Cell; to: Cell; color: string; text: string | null; /** Second line, smaller. */ sub?: string; hit: boolean; melee: boolean; el: Element | null; kind: FxKind; /** Nothing was cast: we only say why. */ refused?: boolean; /** Who it hurt, when it is not only the dummy: 0 for the character, -1 for the one across, else summons. */ hurt?: number[]; /** What it did elsewhere. */ more?: { at: Cell; text: string; color?: string; /** Lines already written above this cell. */ row?: number }[] };
export type Tint = "range" | "blocked" | "zone" | "walk" | "held";

export const FILL: Record<Tint, string> = { range: "rgba(59,130,246,.62)", blocked: "rgba(59,130,246,.2)", zone: "rgba(239,68,68,.72)", walk: "rgba(34,160,84,.55)", held: "rgba(196,140,0,.82)" };

/** A trap on the board. `n`: its rank, 0 for the one being aimed. `glyph`: whose it is, for a glyph; it has no jaws and no rank. */
export type TrapMark = { /** The official icon of the spell that laid it, shown on the plate instead of the jaws. */ icon?: string; /** Its drawing, when it has one of its own. */ art?: TrapArt | null; n: number; at: Cell; cells: Cell[]; color: string; label: string; glyph?: "me" | "foe"; /** A wall between bombs, a portal, or an aura around a fighter: `foe` when it is the other side's, `off` when nothing goes through, `id` its own key. */ kind?: "fire" | "portal" | "aura"; foe?: boolean; off?: boolean; id?: string; /** Where one comes out of this portal. */ out?: Cell };

/** A laid trap, drawn by 1DIFF: open jaws lying on the ground, with the order they were laid in. */
function TrapMarks({ trap }: { trap: TrapMark }) {
  const { x, y } = px(trap.at);
  if (trap.kind === "aura") {
    // A light fill, and an edge that stands out on the sand as well as on the cells one can walk to.
    const on = new Set(trap.cells.map(key));
    const edge = trap.cells.map((c) => {
      const [top, right, low, left] = diamond(c, 1).split(" ");
      const open = (dx: number, dy: number) => !on.has(key({ x: c.x + dx, y: c.y + dy }));
      return `${open(0, -1) ? `M${top}L${right}` : ""}${open(1, 0) ? `M${right}L${low}` : ""}${open(0, 1) ? `M${low}L${left}` : ""}${open(-1, 0) ? `M${left}L${top}` : ""}`;
    }).join("");
    return (
      <g role="img" aria-label={trap.label}>
        {trap.cells.map((c) => <polygon key={key(c)} points={diamond(c, 1)} fill={trap.color} fillOpacity={0.36} />)}
        <path d={edge} fill="none" stroke="#2a1040" strokeOpacity={0.55} strokeWidth={4.6} strokeLinecap="round" />
        <path d={edge} fill="none" stroke={trap.color} strokeWidth={2.6} strokeLinecap="round" strokeDasharray={trap.foe ? "5 4" : undefined} />
      </g>
    );
  }
  if (trap.kind === "fire") {
    return (
      <g role="img" aria-label={trap.label}>
        {trap.cells.map((c) => {
          const p = px(c);
          return (
            <g key={key(c)}>
              <polygon points={diamond(c, 0.94)} fill={trap.color} fillOpacity={0.45} stroke={trap.color} strokeWidth={1.8} />
              <path transform={`translate(${p.x} ${p.y})`} d="M-9 4C-12 -4 -6 -6 -7 -13C-2 -9 -2 -6 -1 -4C1 -9 1 -13 5 -17C5 -9 11 -6 9 4Z" fill={trap.color} stroke="#fff" strokeWidth={1.1} strokeLinejoin="round" />
            </g>
          );
        })}
      </g>
    );
  }
  if (trap.kind === "portal") {
    return (
      <g role="img" aria-label={trap.label} opacity={trap.off ? 0.55 : 1}>
        <polygon points={diamond(trap.at, 0.94)} fill={trap.color} fillOpacity={0.3} stroke={trap.color} strokeWidth={1.8} strokeDasharray={trap.off ? "4 3" : undefined} />
        <g transform={`translate(${x} ${y})`} fill="none" stroke={trap.color} strokeWidth={2}>
          <ellipse rx={15} ry={7.5} fill="#10202a" />
          {!trap.off && <path d="M9 0A9 4.5 0 1 1 0 -4.5A6 3 0 1 1 -5 1A3 1.5 0 0 0 1 0" strokeLinecap="round" />}
          <g transform="translate(13 -8)"><circle r={10} fill="#10202a" strokeWidth={1.8} /><text y={5.2} textAnchor="middle" fontSize={15} fontWeight={800} fill="#fff" stroke="none">{trap.n}</text></g>
        </g>
      </g>
    );
  }
  if (trap.glyph) {
    const line = trap.glyph === "me" ? "#8fc0ff" : "#ff9a8d";
    return (
      <g role={trap.n ? "img" : undefined} aria-label={trap.n ? trap.label : undefined} opacity={trap.n ? 1 : 0.75}>
        {trap.cells.map((c) => <polygon key={key(c)} points={diamond(c, 0.94)} fill={trap.color} fillOpacity={0.36} stroke={line} strokeWidth={1.5} strokeDasharray={trap.n ? undefined : "4 3"} />)}
        <g transform={`translate(${x} ${y})`} fill="none" stroke={line} strokeWidth={1.7} strokeLinejoin="round"><ellipse rx={13} ry={6.5} /><path d="M0 -6.5L11.3 3.2H-11.3ZM0 6.5L11.3 -3.2H-11.3Z" /></g>
      </g>
    );
  }
  return (
    <g role={trap.n ? "img" : undefined} aria-label={trap.n ? `${trap.n}. ${trap.label}` : undefined} opacity={trap.n ? 1 : 0.75}>
      {trap.cells.map((c) => <polygon key={key(c)} points={diamond(c, 0.9)} fill={trap.color} fillOpacity={0.3} stroke={trap.color} strokeWidth={1.8} strokeDasharray={trap.n ? undefined : "4 3"} />)}
      <g transform={`translate(${x} ${y})`} strokeLinejoin="round">
        {trap.art ? <TrapFigure art={trap.art} color={trap.color} /> : trap.icon ? (
          <>
            <ellipse rx={15} ry={7.5} fill="#1d1420" stroke={trap.color} strokeWidth={2.2} />
            <g transform="scale(1 .62)"><image href={trap.icon} x={-10} y={-10} width={20} height={20} /></g>
          </>
        ) : <>
        <ellipse rx={14} ry={7} fill="#1d1420" stroke={trap.color} strokeWidth={2} />
        <path d="M-12 -3L-9 1.5L-6.5 -5L-3 0L0 -6.5L3 0L6.5 -5L9 1.5L12 -3M-12 3L-9 -0.5L-6.5 5L-3 1L0 6.5L3 1L6.5 5L9 -0.5L12 3" fill="none" stroke="#f1ece0" strokeWidth={1.5} /></>}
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

/** The training dummy: the Poutch of the game when we may show it, else a stuffed sack on a post drawn by 1DIFF. */
export function Dummy({ x, y, hurt }: { x: number; y: number; hurt: number | null }) {
  const art = dummyArt();
  if (art) return (
    <g style={{ transform: `translate(${x}px, ${y}px)` }} className="motion-safe:transition-transform motion-safe:duration-300">
      <ellipse cy={1} rx={17} ry={8} fill="#fff3d6" opacity={0.75} />
      <ellipse cy={1} rx={13} ry={5.5} fill="#000" opacity={0.35} />
      <g key={hurt ?? 0} className={cn(hurt !== null && "poutch-shake")}><image href={art} x={-40} y={-74} width={80} height={80} style={{ filter: "brightness(1.2) drop-shadow(0 0 1px #160d12)" }} /></g>
    </g>
  );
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
export type AllyMark = { /** Our own drawing of the creature (its id in the game data), when the game's image is not shown; `leaf`: a tree in leaf. */ draw?: number; leaf?: boolean; n: number; /** Its place in the round, as on its vignette, when it has a turn. */ rank?: number; at: Cell; img: string; /** As it stands in the game, when we may show it. */ art?: string | null; label: string; /** It does nothing by itself: drawn smaller, without a number. */ object: boolean; /** From the other side. */ foe?: boolean; /** The share of its life left, when it has one. */ life?: number; /** Its shield, as a share of its life. */ shield?: number; /** The colour of what it holds: a full vial. */ glow?: string; /** The Lance of a Forgelance, planted in the ground. */ lance?: boolean; /** Another player, not a summon: drawn as a character. `n` is then under -1. */ hero?: { cls: string; sex: "m" | "f"; icons: Partial<Record<SlotId, string>> } };

/** A summon and its number: as it stands in the game when we may show it, else a standing token with the icon of the spell that brought it. */
function Token({ ally, x, y, on, clip, hurt, ghost }: { ally: AllyMark; x: number; y: number; on: boolean; clip: string; hurt: number | null; ghost?: boolean }) {
  const [base, ring] = ally.foe ? ["#8f2f2a", "#ff9a8d"] : ["#6d4591", "#c79be8"];
  return (
    <g style={{ transform: `translate(${x}px, ${y}px)` }} className={cn("motion-safe:transition-transform motion-safe:duration-300", ghost && "opacity-50")} role="img" aria-label={ally.rank ? `${ally.rank}. ${ally.label}` : ally.label}>
      <g key={hurt ?? 0} className={cn(hurt !== null && "poutch-shake")}>
      {ally.lance ? <LanceFigure foe={!!ally.foe} /> : ally.art ? <g>
        <ellipse cy={1} rx={13} ry={6.5} fill="#000" fillOpacity={0.3} stroke={on ? "#22c55e" : ring} strokeWidth={2} />
        <image href={ally.art} x={ally.object ? -20 : -25} y={ally.object ? -36 : -45} width={ally.object ? 40 : 50} height={ally.object ? 40 : 50} style={ally.glow ? { filter: `drop-shadow(0 0 1.5px ${ally.glow}) drop-shadow(0 0 4px ${ally.glow})` } : undefined} />
        {!!ally.rank && (
          <g transform="translate(14 -2)">
            <circle r={5.5} fill={base} stroke="#fff" strokeWidth={1.2} />
            <text y={3} textAnchor="middle" fontSize={8} fontWeight={800} fill="#fff">{ally.rank}</text>
          </g>
        )}
      </g> : ally.draw !== undefined && hasCreatureArt(ally.draw) ? (
        <g transform={ally.object ? "scale(.8)" : "scale(.95)"}>
          <ellipse cy={1} rx={13} ry={5.5} fill="none" stroke={on ? "#22c55e" : ring} strokeWidth={2.4} />
          <CreatureFigure id={ally.draw} leaf={ally.leaf} />
          {!!ally.rank && (
            <g transform="translate(14 -26)">
              <circle r={7} fill={base} stroke="#fff" strokeWidth={1.4} />
              <text y={3.6} textAnchor="middle" fontSize={10} fontWeight={800} fill="#fff">{ally.rank}</text>
            </g>
          )}
        </g>
      ) : <g transform={ally.object ? "scale(.62)" : "scale(.7)"}>
      <ellipse cy={1} rx={13} ry={5.5} fill="#000" opacity={0.3} />
      <path d="M-9 -1L-5 -8H5L9 -1C5 3 -5 3 -9 -1Z" fill={base} stroke="#2a1a12" strokeWidth={1.4} strokeLinejoin="round" />
      <circle cy={-24} r={17} fill="#2a1a12" />
      <image href={ally.img} x={-15} y={-39} width={30} height={30} clipPath={`url(#${clip})`} preserveAspectRatio="xMidYMid slice" />
      <circle cy={-24} r={15.6} fill="none" stroke={on ? "#22c55e" : ring} strokeWidth={2.6} />
      {!!ally.rank && (
        <g transform="translate(13 -12)">
          <circle r={7} fill={base} stroke="#fff" strokeWidth={1.4} />
          <text y={3.6} textAnchor="middle" fontSize={10} fontWeight={800} fill="#fff">{ally.rank}</text>
        </g>
      )}
      </g>}
      </g>
    </g>
  );
}

/** Anyone in creature mode: a coin with its head, low enough to leave the cell behind in sight. */
function Pawn({ x, y, img, label, ring, on, mark, minor, clip, hurt, faded }: { x: number; y: number; img?: string; label: string; /** Its side. */ ring: string; /** It plays now. */ on: boolean; mark: number | null; /** A summon: smaller. */ minor: boolean; clip: string; hurt: number | null; faded?: boolean }) {
  return (
    <g style={{ transform: `translate(${x}px, ${y}px) scale(${minor ? 0.78 : 1})` }} className={cn("motion-safe:transition-transform motion-safe:duration-300", faded && "opacity-50")} role="img" aria-label={mark ? `${mark}. ${label}` : label}>
      <ellipse cy={2.5} rx={9} ry={3.5} fill="#000" opacity={0.35} />
      <g key={hurt ?? 0} className={cn(hurt !== null && "poutch-shake")}>
        <circle cy={-8} r={11} fill="#2a1a12" />
        {img && <image href={img} x={-10} y={-18} width={20} height={20} clipPath={`url(#${clip})`} preserveAspectRatio="xMidYMin slice" />}
        <circle cy={-8} r={10.6} fill="none" stroke={on ? "#ffd98a" : ring} strokeWidth={2.2} />
        {mark !== null && <g transform="translate(9 -1)"><circle r={5.5} fill={ring} stroke="#160d12" strokeWidth={1} /><text y={3} textAnchor="middle" fontSize={8.5} fontWeight={800} fill="#160d12">{mark}</text></g>}
      </g>
    </g>
  );
}

/** The life left, over the head of a fighter, and its shield above it. */
const LifeBar = ({ y, share, shield = 0, foe }: { y: number; share: number; shield?: number; foe: boolean }) => (
  <g transform={`translate(0 ${y})`}>
    <rect x={-17} y={-3} width={34} height={6} rx={3} fill="#1a0f0d" stroke="#fff" strokeOpacity={0.6} strokeWidth={0.8} />
    <rect x={-16} y={-2} width={32} height={4} rx={2} fill={foe ? "#ff5e4a" : "#4b93ff"} className="fight-bar-life" style={{ transform: `scaleX(${Math.max(0, Math.min(1, share))})` }} />
    {shield > 0 && <g><rect x={-17} y={-7.5} width={34} height={4.5} rx={2.2} fill="#1a0f0d" stroke="#fff" strokeOpacity={0.6} strokeWidth={0.8} /><rect x={-16} y={-6.6} width={32 * Math.min(1, shield)} height={2.7} rx={1.3} fill="#35d3cb" /></g>}
  </g>
);

/** States in sight over a head; beyond, the last place says how many more there are. */
const MARKS = 4;
/** The states someone is in, small, over its life bar, with the turns left. */
const StateMarks = ({ list, y }: { list: readonly Badge[]; y: number }) => {
  const seen = list.length > MARKS ? list.slice(0, MARKS - 1) : list;
  const all = list.length > MARKS ? [...seen, null] : seen;
  return (
    <g transform={`translate(0 ${y})`}>
      {all.map((b, i) => (
        <g key={b ? (b.img ?? b.k) : "more"} transform={`translate(${(i - (all.length - 1) / 2) * 16} 0)`}>
          {b?.img ? <image href={b.img} x={-7.5} y={-7.5} width={15} height={15} /> : <circle r={7} fill="#1a0f0d" stroke="#fff" strokeOpacity={0.7} strokeWidth={0.8} />}
          {b && !b.img && <svg x={-5} y={-5} width={10} height={10}><StatIcon k={b.k} className="size-full" /></svg>}
          {!b && <text y={3} textAnchor="middle" fontSize={8} fontWeight={800} fill="#fff">+{list.length - seen.length}</text>}
          {b?.turns != null && <text x={5.5} y={8.5} textAnchor="middle" fontSize={9} fontWeight={800} fill="#fff" stroke="#160d12" strokeWidth={2.4} paintOrder="stroke">{b.turns}</text>}
        </g>
      ))}
    </g>
  );
};

/** The figure of a character on the board: small enough to leave the cells and the blocks around it in sight. */
const FIGURE = { w: 55, h: 64, foot: 58 };
const TOKENS_KEY = "1diff:dofus:creatures";
/** Travelled by a finger before it moves the view instead of touching a cell. */
const SLOP = 8;

/** The arena, over the whole screen: decor, colours of the cells, blocks, the character in its gear, the dummy, and the last hit. */
export function PoutchBoard({ field, insets, me, dummy, walls, tint, onCell, onAim, bodies = false, faces, aim, onDummy, carried, lifted, land, forecasts, traps, allies, who, onAlly, states, ghosts, cls, sex, icons, rival, life, shields, wide = false, fx, labels }: {
  field: Field;
  /** Height taken by the bars at the top and at the bottom of the screen: the fight stays between them. */
  insets: { top: number; bottom: number };
  me: Cell; dummy: Cell; walls: ReadonlySet<string>; tint: (c: Cell) => Tint | null;
  /** `touch`: with a finger, which cannot point at a cell before choosing it. */
  onCell: (c: Cell, touch: boolean) => void;
  /** The cell under the finger or the mouse, null when it leaves. */
  onAim: (c: Cell | null) => void; aim: Cell | null;
  /** A finger on a character with nothing to choose under it means that character. */
  bodies?: boolean;
  /** The heads of the player and of the one across, for the small tokens of the creature mode. */
  faces: { me?: string; dummy?: string };
  /** Touching the dummy itself, not only the cell under it, aims at it. */
  onDummy: boolean;
  /** The dummy is on the shoulders of the character. */
  carried: boolean;
  /** Who is carried by someone, on the same cell. */
  lifted?: ReadonlySet<number>;
  /** Where each would end up after the spell being aimed. */
  land: { me: Cell | null; dummy: Cell | null; others: Cell[] } | null;
  /** What the chosen spell would do from here, written under each target, one thing a line. */
  forecasts: { at: Cell; text: string }[];
  traps: TrapMark[];
  allies: AllyMark[];
  /** Who plays: 0 for the character, -1 for the player across, else a summon. */
  who: number;
  /** Touching this summon, not only the cell under it, chooses it. */
  onAlly: (n: number) => boolean;
  /** The states of the fighters, as icons over their heads. */
  states?: ReadonlyMap<number, readonly Badge[]>;
  /** Those who hide: drawn see-through, where they are for their own side, where they were last seen for the other. */
  ghosts?: ReadonlySet<number>;
  cls: string; sex: "m" | "f"; icons: Partial<Record<SlotId, string>>;
  /** Another player instead of the dummy. */
  rival?: { cls: string; sex: "m" | "f"; icons: Partial<Record<SlotId, string>>; label: string };
  /** The share of life left to each player, drawn over their heads. */
  life?: { me: number; dummy: number };
  /** Their shields, as a share of their life. */
  shields?: { me: number; dummy: number };
  /** Everyone stays in sight: others play, anywhere on the arena. */
  wide?: boolean;
  fx: Fx | null; labels: { board: string; me: string; whole: string; close: string; tokens: string; figures: string };
}) {
  const id = useId();
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [whole, setWhole] = useState(false);
  /** Creature mode, as in the game: small tokens in place of the characters, so that no cell hides behind one. */
  const [small, setSmall] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one read of localStorage after hydration
  useEffect(() => { try { setSmall(localStorage.getItem(TOKENS_KEY) === "1"); } catch {} }, []);
  const shrink = () => { setSmall(!small); try { localStorage.setItem(TOKENS_KEY, small ? "0" : "1"); } catch {} };
  /** The view the player moved by hand. It holds until someone moves on the board. */
  const [held, setHeld] = useState<{ view: View; of: string } | null>(null);
  const [moving, setMoving] = useState(false);
  /** The cell under the pointer when a portal stands there. */
  const [over, setOver] = useState<string | null>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const grip = useRef<{ x: number; y: number; view: View; dragged: boolean } | null>(null);
  useEffect(() => {
    const f = frame.current;
    if (!f) return;
    const see = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    see.observe(f);
    return () => see.disconnect();
  }, []);

  const { w, h } = sizeOf(field);
  const box: Box = { l: -8, t: -22, r: w + 8, b: h + 26 };
  const free = { w: Math.max(1, size.w), h: Math.max(1, size.h - insets.top - insets.bottom) };
  const centre = { x: size.w / 2, y: insets.top + free.h / 2 };
  // In a team, who fell leaves the board.
  const team = allies.some((a) => a.hero);
  const [meOut, dummyOut] = [team && life?.me === 0, team && life?.dummy === 0];
  const playing = allies.find((a) => a.n === who);
  const actor = playing?.at ?? (who === -1 ? dummy : me);
  const foes = [...(dummyOut ? [] : [dummy]), ...allies.filter((a) => a.hero && a.foe).map((a) => a.at)];
  const mine = [...(meOut ? [] : [me]), ...allies.filter((a) => a.hero && !a.foe).map((a) => a.at)];
  const closest = (l: Cell[]) => [...l].sort((a, b) => dist(a, actor) - dist(b, actor))[0] ?? actor;
  // The middle of their bodies: the head must not go under the bar at the top.
  const middle = (c: Cell) => { const p = px(c); return { x: p.x, y: p.y - 26 }; };
  const near = wide ? groupView(free, box, [...mine, ...foes].map(middle)) : closeView(free, box, middle(actor), middle(closest(who === -1 || playing?.foe ? mine : foes)));
  const all = wholeView(free, box);
  const of = [key(actor), key(dummy), field.cells.length, whole, Math.round(free.w), Math.round(free.h)].join();
  const view = held?.of === of ? held.view : whole ? all : near;
  const hurtOf = (n: number) => (fx?.hit && (fx.hurt ?? [-1]).includes(n) ? fx.id : null);
  /** A label stays whole on the screen, moved inside when its fighter stands near the edge. */
  const inSight = (p: { x: number; y: number }, w: number, up: number, down: number) => { const s = text * view.k; return keepIn(view, free, p, { w: w * s, up: up * s, down: down * s }); };
  /** Where a floating number goes. All those of a cell move down together when the highest would be cut, so that they stay one above the other. */
  const spot = (p: { x: number; y: number }, y: number, label: string, font: number, under = "") => {
    const tops = [...(fx?.text && b && b.x === p.x && b.y === p.y ? [b.y - (fx.hit ? 66 : 30)] : []), ...(fx?.more ?? []).filter((x) => { const q = px(x.at); return q.x === p.x && q.y === p.y; }).map((x) => p.y - 52 - (x.row ?? 0) * 21)];
    const top = Math.min(...tops);
    const q = inSight({ x: p.x, y: top }, Math.max(label.length * font, under.length * 13) * 0.6 + 6, 34, 0);
    return `${q.x} ${y + Math.max(0, q.y - top)}`;
  };
  const point = (e: { clientX: number; clientY: number }) => { const r = frame.current!.getBoundingClientRect(); return { x: e.clientX - r.left - centre.x, y: e.clientY - r.top - centre.y }; };

  const cellOf = (e: PointerEvent): Cell | null => {
    const p = worldAt(view, point(e));
    const d = px(dummy);
    const ground = () => cellAt(p.x - W / 2, p.y - TOP, W, (c) => !!tint(c) && tint(c) !== "blocked", field);
    // Small tokens hide nothing: the cell under the finger is the one meant.
    if (small) return ground();
    if (onDummy && !dummyOut && Math.abs(p.x - d.x) < 18 && p.y < d.y + 6 && p.y > d.y - 56) return dummy;
    // The closest to the front first.
    const hit = [...allies].filter((i) => onAlly(i.n)).sort((i, j) => px(j.at).y - px(i.at).y).find((i) => { const q = px(i.at); return Math.abs(p.x - q.x) < 16 && p.y < q.y + 4 && p.y > q.y - (i.hero ? 56 : 36); });
    if (hit) return hit.at;
    return ground();
  };
  /** The character drawn under the pointer, the closest to the front first. */
  const bodyAt = (e: PointerEvent) => {
    const p = worldAt(view, point(e));
    const on = (c: Cell, tall: number) => { const q = px(c); return Math.abs(p.x - q.x) < 16 && p.y < q.y + 6 && p.y > q.y - tall; };
    return [...(meOut ? [] : [{ at: me, tall: 56 }]), ...(dummyOut ? [] : [{ at: dummy, tall: 56 }]), ...allies.map((i) => ({ at: i.at, tall: i.hero ? 56 : 36 }))].sort((i, j) => px(j.at).y - px(i.at).y).find((i) => on(i.at, small ? 14 : i.tall));
  };
  const onGate = (e: PointerEvent) => { const p = worldAt(view, point(e)); const c = cellAt(p.x - W / 2, p.y - TOP, W, () => true, field); const k = c && key(c); setOver(k && traps.some((l) => l.kind === "portal" && key(l.at) === k) ? k : null); };
  const drop = (e: PointerEvent) => { fingers.current.delete(e.pointerId); if (!fingers.current.size) { grip.current = null; setMoving(false); } };

  const pieces: { c: Cell; kind: "wall" | "me" | "dummy" | "ally"; ally?: AllyMark }[] = [...[...walls].map((k) => ({ c: parse(k), kind: "wall" as const })), ...(meOut ? [] : [{ c: me, kind: "me" as const }]), ...(dummyOut ? [] : [{ c: dummy, kind: "dummy" as const }]), ...allies.map((a) => ({ c: a.at, kind: "ally" as const, ally: a }))];
  const up = (p: { kind: string; ally?: AllyMark }) => (p.kind === "dummy" ? carried || !!lifted?.has(-1) : p.kind === "me" ? !!lifted?.has(0) : !!p.ally && !!lifted?.has(p.ally.n));
  // In creature mode the blocks come first: a coin behind one of them stays whole.
  pieces.sort((a, b) => (small ? Number(b.kind === "wall") - Number(a.kind === "wall") : 0) || a.c.x + a.c.y - (b.c.x + b.c.y) || Number(up(a)) - Number(up(b)) || Number(a.kind === "dummy") - Number(b.kind === "dummy"));
  // The life bars and states over the heads: raised where the fighters stand close together.
  const heads = pieces.flatMap((p) => {
    if (p.kind === "wall") return [];
    const { x, y } = px(p.c);
    const at = up(p) ? y - 46 : y;
    const n = p.ally?.n ?? (p.kind === "me" ? 0 : -1);
    const token = !!p.ally && !p.ally.hero;
    const share = p.ally ? p.ally.life : p.kind === "me" ? life?.me : life?.dummy;
    const shield = (p.ally ? p.ally.shield : p.kind === "me" ? shields?.me : shields?.dummy) ?? 0;
    if (share !== undefined && !token && share <= 0) return [];
    const bar = share !== undefined && (!p.ally?.object || share < 1) ? share : null;
    const marks = states?.get(n) ?? [];
    if (bar === null && !marks.length) return [];
    const scale = token || small ? 0.75 : 1;
    const top = marks.length ? (shield ? 23 : 19) : shield ? 7.5 : 3;
    const foot = at - (small ? 23 : !token ? 62 : p.ally!.lance ? 52 : p.ally!.object ? 30 : 34);
    return [{ n, x, foot, scale, share: bar, shield, foe: p.ally ? !!p.ally.foe : n < 0, states: marks, y: foot - top * scale, w: Math.max(34, Math.min(MARKS, marks.length) * 16) * scale, h: (top + 3) * scale }];
  });
  const lifts = barLifts(heads);
  /** The portal under the pointer. */
  const gate = over ? traps.find((l) => l.kind === "portal" && key(l.at) === over) : undefined;
  const a = fx && px(fx.from);
  const b = fx && px(fx.to);
  // Numbers and labels keep the size of the screen's text when the arena is drawn small.
  const text = Math.min(1.5, Math.max(1, 1 / view.k));
  // What a blow would do, under each target: a label that would cover another one goes below it.
  type Tag = { at: Cell; lines: string[]; wide: number; x: number; y: number };
  const tags = [...forecasts].sort((i, j) => px(i.at).y - px(j.at).y).reduce<Tag[]>((placed, f) => {
    const lines = f.text.split("\n");
    const wide = Math.max(...lines.map((l) => l.length)) * 8 + 18;
    const tall = (n: number) => (24 + 18 * (n - 1)) * text;
    const p = px(f.at);
    const q = inSight({ x: p.x, y: p.y + 24 }, wide, 11, 11 + 18 * (lines.length - 1));
    const y = [...placed].sort((i, j) => i.y - j.y).reduce((top, o) => (Math.abs(o.x - q.x) < ((o.wide + wide) / 2) * text && top < o.y + tall(o.lines.length) && o.y < top + tall(lines.length) ? o.y + tall(o.lines.length) : top), q.y);
    return [...placed, { at: f.at, lines, wide, x: q.x, y }];
  }, []);
  return (
    <div ref={frame} className="absolute inset-0 overflow-hidden">
      {size.w > 0 && (
        <svg width={size.w} height={size.h} className={cn("block touch-none select-none", moving ? "cursor-grabbing" : "cursor-pointer")} role="group" aria-label={labels.board}
          onPointerDown={(e) => {
            fingers.current.set(e.pointerId, point(e));
            if (e.pointerType !== "mouse") e.currentTarget.setPointerCapture(e.pointerId);
            grip.current = { ...point(e), view, dragged: fingers.current.size > 1 };
            onAim(fingers.current.size > 1 ? null : cellOf(e));
            onGate(e);
          }}
          onPointerMove={(e) => {
            const g = grip.current;
            const old = fingers.current.get(e.pointerId);
            if (!g || !old) { onGate(e); return onAim(cellOf(e)); }
            const p = point(e);
            const other = [...fingers.current].find(([n]) => n !== e.pointerId)?.[1];
            fingers.current.set(e.pointerId, p);
            if (other) {
              const gap = (q: { x: number; y: number }) => Math.max(20, Math.hypot(q.x - other.x, q.y - other.y));
              const mid = { x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 };
              setMoving(true);
              setHeld({ of, view: zoomAt(view, free, box, gap(p) / gap(old), mid) });
              g.dragged = true;
              return;
            }
            if (!g.dragged && Math.hypot(p.x - g.x, p.y - g.y) < SLOP) return;
            if (!g.dragged) { g.dragged = true; setMoving(true); onAim(null); }
            setHeld({ of, view: clampView({ ...view, x: view.x - (p.x - old.x) / view.k, y: view.y - (p.y - old.y) / view.k }, free, box) });
          }}
          onPointerLeave={(e) => { if (e.pointerType === "mouse") { drop(e); onAim(null); setOver(null); } }}
          onPointerCancel={(e) => { drop(e); onAim(null); }}
          onPointerUp={(e) => {
            const still = grip.current && !grip.current.dragged && e.button === 0;
            // A finger on a character with nothing to choose under it: that character is the one meant.
            const c = still ? cellOf(e) ?? (bodies && e.pointerType !== "mouse" ? bodyAt(e)?.at : null) : null;
            drop(e);
            if (e.pointerType !== "mouse") onAim(null);
            if (c) onCell(c, e.pointerType !== "mouse");
          }}
          onWheel={(e) => setHeld({ of, view: zoomAt(view, free, box, Math.exp(-e.deltaY / 500), point(e)) })}
        >
          <g className={cn(!moving && "motion-safe:transition-transform motion-safe:duration-300")} style={{ transform: `translate(${centre.x - view.x * view.k}px, ${centre.y - view.y * view.k}px) scale(${view.k})` }}>
            <defs><pattern id={`${id}h`} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={2} height={6} fill="#5c3d00" opacity={0.55} /></pattern><clipPath id={`${id}t`}><circle cy={-24} r={15} /></clipPath><clipPath id={`${id}p`}><circle cy={-8} r={10} /></clipPath></defs>
            <ArenaDecor field={field} walls={walls} id={id} />
            {field.cells.map((c) => { const on = tint(c); return on && <polygon key={key(c)} points={diamond(c, 0.94)} fill={FILL[on]} stroke={FILL[on]} strokeWidth={1.4} pointerEvents="none" />; })}
            {/* A cell that costs more is told by its outline and its lines too, not by its colour alone. */}
            {field.cells.map((c) => tint(c) === "held" && <polygon key={key(c)} points={diamond(c, 0.86)} fill={`url(#${id}h)`} stroke="#5c3d00" strokeWidth={2.6} pointerEvents="none" />)}
            <g pointerEvents="none">
              {traps.map((l) => <TrapMarks key={l.id ?? `${l.n}.${l.glyph ?? ""}`} trap={l} />)}
              {[...(meOut ? [] : [{ n: 0, at: me, foe: false }]), ...allies].map((x) => <polygon key={x.n} points={diamond(x.at, 0.92)} fill={x.foe ? "#ef4444" : x.n > 0 ? "#a86fd0" : x.n ? "#22b8cf" : "#3b82f6"} fillOpacity={0.8} stroke={x.n === who ? "#ffd98a" : "#e6efff"} strokeWidth={x.n === who ? 2.6 : 1.6} />)}
              {!dummyOut && <polygon points={diamond(dummy, 0.92)} fill="#ef4444" fillOpacity={0.8} stroke={who === -1 ? "#ffd98a" : "#ffd6cf"} strokeWidth={who === -1 ? 2.6 : 1.8} />}
              {aim && <polygon points={diamond(aim, 0.94)} fill="rgba(255,255,255,.32)" stroke="#fff" strokeWidth={2.4} />}
              {land?.dummy && <polygon points={diamond(land.dummy, 0.8)} fill="rgba(239,68,68,.4)" stroke="#c81e1e" strokeWidth={2.4} strokeDasharray="5 4" />}
              {land?.others.map((c) => <polygon key={key(c)} points={diamond(c, 0.8)} fill="rgba(168,111,208,.45)" stroke="#8a4fb5" strokeWidth={2.4} strokeDasharray="5 4" />)}
              {land?.me && <polygon points={diamond(land.me, 0.8)} fill="rgba(59,130,246,.4)" stroke="#1d4ed8" strokeWidth={2.4} strokeDasharray="5 4" />}
            </g>
            <g pointerEvents="none">
              {pieces.map(({ c, kind, ally }) => {
                const { x, y: ground } = px(c);
                const y = up({ kind, ally }) ? ground - 46 : ground;
                if (kind === "wall") return <Block key={`w${key(c)}`} c={c} />;
                if (small && !ally?.lance) {
                  const n = ally?.n ?? (kind === "me" ? 0 : -1);
                  const foe = ally ? !!ally.foe : kind === "dummy";
                  const left = ally ? ally.life : kind === "me" ? life?.me : life?.dummy;
                  return <Pawn key={`p${n}`} x={x} y={y} img={ally ? ally.img : kind === "me" ? faces.me : (faces.dummy ?? dummyArt() ?? undefined)} label={ally ? ally.label : kind === "me" ? labels.me : (rival?.label ?? "Poutch")} ring={foe ? "#ff5e4a" : ally && !ally.hero ? "#c79be8" : n ? "#22b8cf" : "#4b93ff"} on={n === who} mark={(ally && !ally.hero && ally.rank) || null} minor={!!ally && !ally.hero} clip={`${id}p`} hurt={hurtOf(n)} faded={ghosts?.has(n) || (left !== undefined && left <= 0 && !ally?.object)} />;
                }
                if (ally && !ally.hero) return <Token key={`a${ally.n}`} ally={ally} x={x} y={y} on={ally.n === who} clip={`${id}t`} hurt={hurtOf(ally.n)} ghost={ghosts?.has(ally.n)} />;
                if (kind === "dummy" && !rival) return <Dummy key="dummy" x={x} y={y} hurt={hurtOf(-1)} />;
                const hero = ally?.hero ? { n: ally.n, ...ally.hero, label: ally.label, left: ally.life } : kind === "me" ? { n: 0, cls, sex, icons, label: labels.me, left: life?.me } : { n: -1, ...rival!, left: life?.dummy };
                // Aiming at someone behind: who stands in front lets them be seen.
                const q = aim && pieces.some((o) => o.kind !== "wall" && key(o.c) === key(aim)) ? px(aim) : null;
                const hides = !!q && y > q.y && y - q.y < 46 && Math.abs(x - q.x) < 26;
                const strikes = !!fx && !fx.refused && who === hero.n;
                const hurt = hurtOf(hero.n);
                const toward = strikes && fx.hit && b ? Math.sign(b.x - x) * 5 : 0;
                return (
                  <g key={`h${hero.n}`} style={{ transform: `translate(${x - FIGURE.w / 2}px, ${y - FIGURE.foot}px)` }} className={cn("motion-safe:transition-[transform,opacity] motion-safe:duration-300", hero.left !== undefined && hero.left <= 0 ? "opacity-25" : hides && "opacity-40")}>
                    <ellipse cx={FIGURE.w / 2} cy={FIGURE.foot + 1} rx={11} ry={4.5} fill="#000" opacity={0.35} />
                    <g key={fx?.id ?? 0} className={cn(strikes && "poutch-lunge", hurt !== null && !strikes && "poutch-shake")} style={{ "--lx": `${toward}px` } as CSSProperties}>
                      <svg width={FIGURE.w} height={FIGURE.h} opacity={ghosts?.has(hero.n) ? 0.5 : undefined}><ClassFigure cls={hero.cls} sex={hero.sex} icons={hero.icons} label={hero.label} className="size-full" inSvg move={strikes ? "attaque" : hurt !== null ? "coup" : "repos"} /></svg>
                    </g>
                  </g>
                );
              })}
              {/* Over everybody, so that a neighbour hides none of them. */}
              {heads.map((o) => (
                <g key={`b${o.n}`} style={{ transform: `translate(${o.x}px, ${o.foot - (lifts.get(o.n) ?? 0)}px) scale(${o.scale})` }} className="motion-safe:transition-transform motion-safe:duration-300" opacity={ghosts?.has(o.n) ? 0.5 : undefined}>
                  {o.share !== null && <LifeBar y={0} share={o.share} shield={o.shield} foe={o.foe} />}
                  {o.states.length > 0 && <StateMarks list={o.states} y={o.share === null ? -5 : o.shield ? -16 : -12} />}
                </g>
              ))}
              {gate?.out && <path d={`M${px(gate.at).x} ${px(gate.at).y}L${px(gate.out).x} ${px(gate.out).y}`} stroke="#fff" strokeWidth={2.4} strokeDasharray="6 5" strokeLinecap="round" />}
              {gate && (() => {
                const wide = gate.label.length * 8 + 18;
                const p = px(gate.at);
                const q = inSight({ x: p.x, y: p.y + 26 }, wide, 11, 11);
                return <g transform={`translate(${q.x} ${q.y}) scale(${text})`}><rect x={-wide / 2} y={-11} width={wide} height={22} rx={11} fill="#160d12" stroke={gate.color} strokeWidth={1.4} /><text y={5} textAnchor="middle" fontSize={14} fontWeight={700} fill="#fff">{gate.label}</text></g>;
              })()}
              {tags.map(({ at: spot, lines, wide, x, y }) => (
                <g key={key(spot)} transform={`translate(${x} ${y}) scale(${text})`}>
                  <rect x={-wide / 2} y={-11} width={wide} height={22 + 18 * (lines.length - 1)} rx={11} fill="#160d12" stroke="#ff9d2e" strokeWidth={1.4} />
                  {lines.map((l, j) => <text key={j} y={5 + 18 * j} textAnchor="middle" fontSize={14} fontWeight={800} fill="#fff">{l}</text>)}
                </g>
              ))}
              {fx && a && b && (
                <g key={fx.id}>
                  {!fx.refused && <SpellFx from={a} to={b} el={fx.el ?? "neutral"} color={fx.color} kind={fx.kind} hit={fx.hit} melee={fx.melee} />}
                  {fx.text && (
                    <g transform={`translate(${spot(b, b.y - (fx.hit ? 66 : 30), fx.text, fx.hit ? 28 : 16, fx.sub)}) scale(${text})`}>
                      <g className="poutch-number" textAnchor="middle" fill={fx.color} stroke="#fff" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round" fontWeight={800}>
                        <text fontSize={fx.hit ? 28 : 16}>{fx.text}</text>
                        {fx.sub && <text y={16} fontSize={13}>{fx.sub}</text>}
                      </g>
                    </g>
                  )}
                  {fx.more?.map((x, i) => {
                    const p = px(x.at);
                    return <g key={i} transform={`translate(${spot(p, p.y - 52 - (x.row ?? 0) * 21, x.text, x.row ? 17 : 20)}) scale(${text})`}><text className="poutch-number" textAnchor="middle" fontSize={x.row ? 17 : 20} fill={x.color ?? fx.color} stroke="#fff" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round" fontWeight={800}>{x.text}</text></g>;
                  })}
                </g>
              )}
            </g>
          </g>
        </svg>
      )}
      <div style={{ bottom: insets.bottom + 8 }} className="absolute right-2 z-10 grid gap-1.5">
        <button type="button" onClick={shrink} aria-pressed={small} aria-label={labels.tokens} title={small ? labels.figures : labels.tokens} className="grid size-11 place-items-center rounded-xl border border-white/20 bg-[#160d12]/85 text-white aria-pressed:border-info aria-pressed:bg-info/25"><PawnIcon className="size-5" aria-hidden /></button>
        {near.k > all.k && (
          <button type="button" onClick={() => { setHeld(null); setWhole(!whole); }} aria-label={whole ? labels.close : labels.whole} title={whole ? labels.close : labels.whole} className="grid size-11 place-items-center rounded-xl border border-white/20 bg-[#160d12]/85 text-white">
            {whole ? <ZoomIn className="size-5" aria-hidden /> : <Maximize2 className="size-5" aria-hidden />}
          </button>
        )}
      </div>
    </div>
  );
}
