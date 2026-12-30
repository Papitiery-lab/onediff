import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { effectLine, tells, type Meta } from "../catalog-lite";
import { STAT_BY_ID, type Effect as EffectRow } from "../model";
import type { Element } from "../poutch/damage";

/**
 * The icons of the Dofus stats, drawn by 1DIFF. They are built like a small language, so that a new one can be guessed:
 * the bare symbol is the stat itself, a burst is damage, a full shield a resistance in percent, an empty shield a fixed resistance,
 * a heart a steal, a red minus a removal. The name always stays next to the icon: the drawing is hidden from screen readers.
 */
export const EL_COLOR: Record<Element, string> = { neutral: "#a7a196", earth: "#b3793f", fire: "#e2552c", water: "#3b97d8", air: "#55ab50" };

const GLYPH = {
  star: "M12 1.8l3 6.5 7.1.8-5.3 4.8 1.5 7L12 17.4l-6.3 3.5 1.5-7L1.9 9.1 9 8.3z",
  boot: "M7.5 2.2H15v8.9l5.3 2.6c1.5.7 2.2 1.8 2.2 3.3v1.2H5.4l.3-4 1.8-3.4zM5.3 19.7h17.2v2.1H5.3z",
  eye: "M12 4.6C6.4 4.6 2.7 8.7 1.2 12c1.5 3.3 5.2 7.4 10.8 7.4s9.3-4.1 10.8-7.4C21.3 8.7 17.6 4.6 12 4.6zm0 2.9a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2.3a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z",
  heart: "M12 21.3C5.3 16.2 1.8 12.5 1.8 8.2 1.8 5 4.2 2.8 7 2.8c2 0 3.9 1.1 5 3 1.1-1.9 3-3 5-3 2.8 0 5.2 2.2 5.2 5.4 0 4.3-3.5 8-10.2 13.1z",
  book: "M1.6 4.2C5 3.2 8.7 3.7 11.2 5.6v15C8.7 18.7 5 18.3 1.6 19.2zM22.4 4.2c-3.4-1-7.1-.5-9.6 1.4v15c2.5-1.9 6.2-2.3 9.6-1.4z",
  rock: "M1.2 20.8L8.3 5.4l4.3 7.3 2.7-4.3 7.5 12.4z",
  flame: "M12.8 1.5c.9 4.3-6.3 6.9-6.3 13.2 0 4.5 2.7 7.7 6.2 7.7 3.6 0 6.5-3 6.5-7.2 0-3.2-1.6-5.3-3-7-.2 1.7-.9 2.8-2 3.4.5-3.8-.1-7.4-1.4-10.1z",
  drop: "M12 1.5c3.8 5.3 7.4 9 7.4 13.5a7.4 7.4 0 0 1-14.8 0C4.6 10.5 8.2 6.8 12 1.5z",
  leaf: "M21.5 2.5C10.5 2.5 3.3 7 3.3 14c0 1.5.4 2.9 1.1 4.1l-2 2.7 1.7 1.2 1.9-2.6c1.3.8 2.9 1.2 4.6 1.2 7.9 0 10.9-8.6 10.9-18.1zM16 8.2c-1.8 4.3-4.6 7.1-8.5 8.8 2.6-3 5.2-6 8.5-8.8z",
  ring: "M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zm0 4.6a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8z",
  up: "M12 1.8l9.3 9.3-3.2 3.2L12 8.2l-6.1 6.1-3.2-3.2zM12 11l7.2 7.2-3 3L12 17l-4.2 4.2-3-3z",
  sword: "M22 2l-1 6-9.3 9.3-5-5L16 3zM4.8 11.6l7.6 7.6-2 2-7.6-7.6zM5.3 16.9l1.8 1.8L4 21.8 2.2 20z",
  arrow: "M22 2l-1.5 8.6-2.5-2.5L8.9 17.2l.4 2.2L6.5 22l-.8-3.7L2 17.5l2.6-2.8 2.2.4L15.9 6l-2.5-2.5z",
  hammer: "M12.2 1.8L22.2 11.8l-3.8 3.8-2.7-2.7-8.8 8.8-4.6-4.6 8.8-8.8-2.7-2.7z",
  spark: "M12 1l2.8 8.2L23 12l-8.2 2.8L12 23l-2.8-8.2L1 12l8.2-2.8z",
  push: "M1.5 9.3h7.7V4.6L17 12l-7.8 7.4v-4.7H1.5zM18.7 3h3.6v18h-3.6z",
  bolt: "M14.5 1L3.8 13.6h6.1L8 23 20.2 9.6h-7z",
  cross: "M8.7 2.2h6.6v6.5h6.5v6.6h-6.5v6.5H8.7v-6.5H2.2V8.7h6.5z",
  paw: "M12 11.3c3.2 0 6.3 3.3 6.3 6.3 0 2.5-2 3.6-3.6 3.2-1.8-.4-3.6-.4-5.4 0-1.6.4-3.6-.7-3.6-3.2 0-3 3.1-6.3 6.3-6.3zM4 8.3a2.5 2.9 0 1 1 0 5.8 2.5 2.9 0 0 1 0-5.8zM8.6 2.5a2.5 3.2 0 1 1 0 6.4 2.5 3.2 0 0 1 0-6.4zM15.4 2.5a2.5 3.2 0 1 1 0 6.4 2.5 3.2 0 0 1 0-6.4zM20 8.3a2.5 2.9 0 1 1 0 5.8 2.5 2.9 0 0 1 0-5.8z",
  weight: "M8.6 5.4a3.4 3.4 0 1 1 6.8 0c0 1-.4 1.900-1.100 2.500h4.100l3.500 13.700H2.100L5.600 7.900h4.100a3.400 3.400 0 0 1-1.100-2.500zm2.200 0a1.200 1.200 0 1 0 2.400 0 1.200 1.200 0 0 0-2.400 0z",
  root: "M10.200 1.500h3.600V10l6.700 7.200-2.600 2.400-4.100-4.300v7.200h-3.600v-7.200l-4.100 4.300-2.600-2.400L10.200 10z",
  crack: "M12 21.300C5.300 16.200 1.800 12.500 1.800 8.200 1.800 5 4.200 2.800 7 2.800c2 0 3.900 1.100 5 3 1.100-1.900 3-3 5-3 2.800 0 5.200 2.200 5.200 5.400 0 4.300-3.500 8-10.200 13.100zM12.600 5.500L8.400 11l3.800 2-2.400 5.600 6.200-6.900-3.700-1.900z",
  lock: "M6 10V7.8a6 6 0 0 1 12 0V10h2.2v11.8H3.8V10zm3.2 0h5.6V7.8a2.8 2.8 0 0 0-5.6 0z",
  flee: "M11.5 4l10.8 8-10.8 8v-4.8H8.8V8.8h2.7zM1.5 8.8h2.3v6.4H1.5zM5.1 8.8h2.4v6.4H5.1z",
  glass: "M4.3 1.7h15.4v3.8L14.2 12l5.5 6.5v3.8H4.3v-3.8L9.8 12 4.3 5.5z",
  gem: "M6 3h12l4.8 6.6L12 21.7 1.2 9.6zM8.3 9.6L12 16.7l3.7-7.1z",
  trap: "M1.5 9.5l3.3-6 3.6 6L12 3.5l3.6 6 3.6-6 3.3 6v3h-21zM1.5 14.5h21l-2.3 6.8H3.8z",
} as const;
type Glyph = keyof typeof GLYPH;
type Shape = "bare" | "burst" | "shield" | "outline" | "steal" | "loss";
type Look = [shape: Shape, glyph: Glyph, color: string];

const AP = "#3d86e0";
const MP = "#3fa65a";
const HIT = "#d0672a";
const STEEL = "#7c86a3";
const GOLD = "#d39a1b";
const EL_GLYPH: Record<Element, Glyph> = { neutral: "ring", earth: "rock", fire: "flame", water: "drop", air: "leaf" };

const LOOK: Record<string, Look> = {
  ap: ["bare", "star", AP],
  mp: ["bare", "boot", MP],
  range: ["bare", "eye", "#22a39b"],
  vit: ["bare", "heart", "#e0434f"],
  wis: ["bare", "book", "#9461d8"],
  str: ["bare", "rock", EL_COLOR.earth],
  int: ["bare", "flame", EL_COLOR.fire],
  cha: ["bare", "drop", EL_COLOR.water],
  agi: ["bare", "leaf", EL_COLOR.air],
  neutral: ["bare", "ring", EL_COLOR.neutral],
  power: ["bare", "up", GOLD],
  weaponPower: ["bare", "hammer", GOLD],
  crit: ["bare", "bolt", GOLD],
  heal: ["bare", "cross", "#e5609a"],
  summons: ["bare", "paw", "#a86fd0"],
  init: ["bare", "glass", GOLD],
  pp: ["bare", "gem", "#2fb0b0"],
  flee: ["bare", "flee", "#6a9fd0"],
  lock: ["bare", "lock", "#b98a4e"],
  surv: ["shield", "heart", "#e0434f"],
  dmg: ["burst", "sword", HIT],
  critDmg: ["burst", "bolt", GOLD],
  pushDmg: ["burst", "push", STEEL],
  meleeDmg: ["burst", "sword", "#b0455c"],
  rangedDmg: ["burst", "arrow", "#22908a"],
  weaponDmg: ["burst", "hammer", STEEL],
  spellDmg: ["burst", "spark", "#9461d8"],
  finalDmg: ["burst", "up", GOLD],
  trapDmg: ["burst", "trap", "#8a6a4a"],
  trapPower: ["bare", "trap", "#b98a4e"],
  reflect: ["shield", "flee", STEEL],
  critRes: ["outline", "bolt", GOLD],
  pushRes: ["outline", "push", STEEL],
  meleeRes: ["shield", "sword", "#b0455c"],
  rangedRes: ["shield", "arrow", "#22908a"],
  apDodge: ["shield", "star", AP],
  mpDodge: ["shield", "boot", MP],
  apLoss: ["loss", "star", AP],
  mpLoss: ["loss", "boot", MP],
  shield: ["shield", "up", "#2fb0b0"],
  poison: ["loss", "heart", "#7a9a2e"],
  // The states of a fight, and what goes with them.
  grounded: ["bare", "weight", "#8b93ad"],
  rooted: ["bare", "root", "#d29a5c"],
  fixed: ["shield", "lock", "#b27a3f"],
  steady: ["shield", "push", "#b27a3f"],
  peaceful: ["loss", "sword", HIT],
  unhealable: ["loss", "cross", "#e5609a"],
  disarmed: ["loss", "hammer", STEEL],
  hidden: ["loss", "eye", "#9461d8"],
  seen: ["burst", "eye", "#22a39b"],
  shorten: ["loss", "glass", GOLD],
  erosion: ["bare", "crack", "#c2603f"],
  healTaken: ["shield", "cross", "#e5609a"],
};
for (const [el, name] of [["neutral", "Neutral"], ["earth", "Earth"], ["fire", "Fire"], ["water", "Water"], ["air", "Air"]] as const) {
  LOOK[`dmg${name}`] = ["burst", EL_GLYPH[el], EL_COLOR[el]];
  LOOK[`res${name}`] = ["shield", EL_GLYPH[el], EL_COLOR[el]];
  LOOK[`flatRes${name}`] = ["outline", EL_GLYPH[el], EL_COLOR[el]];
  LOOK[`steal${name}`] = ["steal", EL_GLYPH[el], EL_COLOR[el]];
}
export const hasStatIcon = (k: string) => k in LOOK;

/** The stat that stands for an element alone. */
export const EL_STAT: Record<Element, string> = { neutral: "neutral", earth: "str", fire: "int", water: "cha", air: "agi" };

/** Lines written on weapons and traps: they do not count in the sheet but have their icon too. */
const EXTRA: Record<number, string> = {
  195: "dmgNeutral", 194: "dmgEarth", 198: "dmgFire", 214: "dmgWater", 189: "dmgAir", 248: "dmg",
  223: "stealNeutral", 221: "stealEarth", 193: "stealFire", 203: "stealWater", 224: "stealAir",
  179: "ap", 238: "mp", 261: "heal", 278: "heal", 106: "trapPower", 112: "trapDmg", 225: "pushDmg", 249: "reflect",
};
export const statOfEffect = (id: number): string | undefined => STAT_BY_ID[id] ?? EXTRA[id];

const SHIELD = "M12 1l9.5 3.2v7.3c0 5.6-3.8 9.6-9.5 11.7-5.7-2.1-9.5-6.1-9.5-11.7V4.2z";
const BURST = Array.from({ length: 20 }, (_, i) => {
  const r = i % 2 ? 9.6 : 12;
  const a = (i * Math.PI) / 10;
  return `${(12 + r * Math.sin(a)).toFixed(1)},${(12 - r * Math.cos(a)).toFixed(1)}`;
}).join(" ");
const inside = (glyph: Glyph, scale: number, fill: string, cy = 12): ReactNode => (
  <path d={GLYPH[glyph]} fill={fill} fillRule="evenodd" transform={`translate(${12 - 12 * scale} ${cy - 12 * scale}) scale(${scale})`} />
);

export function StatIcon({ k, className }: { k: string; className?: string }) {
  const look = LOOK[k];
  if (!look) return null;
  const [shape, glyph, color] = look;
  return (
    <svg viewBox="0 0 24 24" aria-hidden focusable="false" className={cn("inline-block size-4 shrink-0", className)}>
      {shape === "bare" && <path d={GLYPH[glyph]} fill={color} fillRule="evenodd" />}
      {shape === "burst" && <><polygon points={BURST} fill={color} />{inside(glyph, 0.6, "#fff")}</>}
      {shape === "shield" && <><path d={SHIELD} fill={color} />{inside(glyph, 0.58, "#fff", 11.4)}</>}
      {shape === "outline" && <><path d={SHIELD} fill={color} fillOpacity={0.14} stroke={color} strokeWidth={1.9} transform="translate(1 1) scale(.917)" />{inside(glyph, 0.52, color, 11.4)}</>}
      {shape === "steal" && <><path d={GLYPH.heart} fill={color} transform="translate(-1.4 -1.4) scale(1.12)" />{inside(glyph, 0.5, "#fff", 10.8)}</>}
      {shape === "loss" && <><path d={GLYPH[glyph]} fill={color} fillRule="evenodd" transform="scale(.86)" /><circle cx={17.8} cy={17.8} r={5.7} fill="#cf2f3d" /><rect x={14.6} y={16.7} width={6.4} height={2.2} rx={0.6} fill="#fff" /></>}
    </svg>
  );
}

/** A stat's icon and its name (or any text), on one line. */
export const StatText = ({ k, children, className }: { k: string; children: ReactNode; className?: string }) => (
  <span className={cn("inline-flex items-center gap-1.5", className)}>
    <StatIcon k={k} />
    <span className="min-w-0">{children}</span>
  </span>
);

/** An item's effects with their icons: a column on an item's page, or a few that wrap in a list. */
export function EffectList({ meta, effects, lang, inline, className }: { meta: Meta; effects: EffectRow[]; lang: "fr" | "en"; inline?: boolean; className?: string }) {
  return (
    <span className={cn(inline ? "flex flex-wrap gap-x-2.5 gap-y-0.5" : "grid gap-1.5", className)}>
      {effects.filter(tells).map((e, i) => {
        const k = statOfEffect(e[0]);
        return (
          <span key={i} className={cn("inline-flex min-w-0 items-center", inline ? "gap-1" : "gap-2")}>
            {k ? <StatIcon k={k} className={inline ? "size-3.5" : "size-5"} /> : inline ? null : <span className="size-5 shrink-0" />}
            <span className={cn("min-w-0", !inline && e[2] < 0 && "text-danger")}>{effectLine(meta, e, lang)}</span>
          </span>
        );
      })}
    </span>
  );
}

/** What a build shows in a list: AP, MP, range and vitality. */
export function BuildStats({ stats, names }: { stats: Record<string, number>; names: (k: string) => string }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
      {["ap", "mp", "range", "vit"].map((k) => (
        <li key={k} className="inline-flex items-center gap-1">
          <StatIcon k={k} /> <b className="tabular-nums">{stats[k]}</b> <span className="text-xs text-muted-foreground">{names(k)}</span>
        </li>
      ))}
    </ul>
  );
}
