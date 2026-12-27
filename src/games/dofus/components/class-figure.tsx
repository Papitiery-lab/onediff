"use client";

import { useState, type ReactNode } from "react";
import { officialArt } from "../look";
import { lookOf } from "../look";
import type { SlotId } from "../model";

const INK = "#1d1420";
const BODY = {
  m: "M112 214C136 202 184 202 208 214C212 244 200 270 196 312C174 322 146 322 124 312C120 270 108 244 112 214Z",
  f: "M122 214C140 204 180 204 198 214C204 238 192 262 190 276L196 312C172 322 148 322 124 312L130 276C128 262 116 238 122 214Z",
};
const FACE = "M101 122C99 156 112 182 134 196C150 206 170 206 186 196C208 182 221 156 219 122C216 88 192 72 160 72C128 72 104 88 101 122Z";
const HAIR = {
  m: "M92 136C78 104 90 70 116 58L108 44L134 50L140 32L160 46L182 30L186 50L214 46L206 60C232 74 240 106 228 136C224 124 218 114 208 106L200 122L190 102L176 122L162 102L146 122L134 102L118 120L110 106C102 114 96 124 92 136Z",
  f: "M94 138C82 84 116 46 164 46C212 46 240 86 226 138C222 124 214 114 204 104C198 116 190 122 178 126C182 116 182 108 180 100C164 118 136 126 114 118C104 122 98 130 94 138Z",
};

/** Where each worn item sits on the drawing: centre, size, and whether its picture is mirrored (weapons are drawn handle down-left). */
const WORN: Partial<Record<SlotId, [x: number, y: number, size: number, mirror?: boolean]>> = {
  cloak: [160, 256, 228], belt: [160, 304, 84], boots: [160, 376, 96], amulet: [160, 240, 58], hat: [160, 74, 168], shield: [250, 282, 112], weapon: [40, 240, 146, true], pet: [286, 380, 84], mount: [286, 372, 104],
};

function Eye({ x, look }: { x: number; look: number }) {
  return (
    <>
      <path d={`M${x - 13} 150C${x - 12} 132 ${x + 12} 132 ${x + 13} 150C${x + 10} 164 ${x - 10} 164 ${x - 13} 150Z`} fill="#fffaf0" stroke="none" />
      <ellipse cx={x + look} cy={149} rx={7.5} ry={10.5} fill={INK} stroke="none" />
      <circle cx={x + look - 2.5} cy={144.5} r={2.6} fill="#fff" stroke="none" />
      <path d={`M${x - 15} 148C${x - 12} 130 ${x + 12} 130 ${x + 15} 148`} fill="none" />
    </>
  );
}

type FigureProps = { cls: string; sex: "m" | "f"; icons: Partial<Record<SlotId, string>>; label: string; className?: string };

type Place = [x: number, y: number, size: number, mirror?: boolean];
/** Where worn items sit on Ankama's picture. Every picture has its own pose, so each one needs its own points; without them the picture stays bare. */
const ON_ART: Record<string, Partial<Record<SlotId, Place>>> = {
  "sacrieur-m": { cloak: [98, 172, 128], boots: [98, 336, 66], belt: [104, 186, 62], amulet: [104, 128, 30], hat: [96, 38, 84], shield: [146, 214, 66], weapon: [36, 196, 100, true], pet: [172, 338, 58], mount: [172, 332, 72] },
  "sacrieur-f": { cloak: [84, 176, 122], boots: [82, 338, 64], belt: [76, 190, 60], amulet: [74, 126, 28], hat: [74, 42, 84], shield: [120, 226, 64], weapon: [14, 204, 98, true], pet: [156, 340, 58], mount: [156, 334, 72] },
};
const OVER: SlotId[] = ["boots", "belt", "amulet", "hat", "shield", "weapon", "pet", "mount"];

/** The character of a class: Ankama's picture when we may show one, else (switch off, class without one, picture that fails) our own drawing. */
export function ClassFigure(props: FigureProps) {
  const art = officialArt(props.cls, props.sex);
  const [failed, setFailed] = useState("");
  if (!art || failed === art.src) return <DrawnFigure {...props} />;
  const at = ON_ART[`${props.cls}-${props.sex}`] ?? {};
  const item = (slot: SlotId) => {
    const [place, src] = [at[slot], props.icons[slot]];
    if (!place || !src) return null;
    const [x, y, size, mirror] = place;
    return <image key={slot + src} href={src} x={-size / 2} y={-size / 2} width={size} height={size} transform={`translate(${x} ${y})${mirror ? " scale(-1 1)" : ""}`} />;
  };
  return (
    <svg viewBox={`-42 -14 256 ${art.height + 14}`} role="img" aria-label={props.label} className={props.className}>
      {item("cloak")}
      <svg width={art.width / 2} height={art.height} viewBox={art.viewBox}>
        <image key={art.src} href={art.src} width={art.width} height={art.height} onError={() => setFailed(art.src)} />
      </svg>
      {OVER.map(item)}
    </svg>
  );
}

/**
 * The character of the sheet, drawn by 1DIFF (no picture of the game's characters): it takes the colours of the class and wears the
 * items of the build, their icons laid where they are worn. `icons` gives the picture of each filled slot.
 */
function DrawnFigure({ cls, sex, icons, label, className }: FigureProps) {
  const [skin, hair, main, trim, detail, legs] = lookOf(cls, sex);
  const f = sex === "f";
  const id = `fig-${cls || "x"}-${sex}`;
  const shade = { fill: "#1a0d2e", opacity: 0.22, stroke: "none" };
  const wear = (slot: SlotId): ReactNode => {
    const at = WORN[slot];
    const src = icons[slot];
    if (!at || !src) return null;
    const [x, y, size, mirror] = at;
    // Keyed by the picture: a newly chosen item lands on the character instead of just appearing.
    return (
      <g key={slot + src} transform={`translate(${x} ${y})${mirror ? " scale(-1 1)" : ""}`}>
        <image href={src} x={-size / 2} y={-size / 2} width={size} height={size} className="motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-75 motion-safe:duration-300 [transform-box:fill-box] [transform-origin:center]" />
      </g>
    );
  };
  return (
    <svg viewBox="-34 -14 374 440" role="img" aria-label={label} className={className} stroke={INK} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <clipPath id={`${id}-b`}><path d={BODY[sex]} /></clipPath>
        <clipPath id={`${id}-f`}><path d={FACE} /></clipPath>
        <clipPath id={`${id}-h`}><path d={HAIR[sex]} /></clipPath>
      </defs>
      <ellipse cx={160} cy={408} rx={98} ry={12} fill="#000" opacity={0.28} stroke="none" />
      {wear("cloak")}
      {f && <path d="M102 116C78 160 74 220 92 268C104 262 108 254 112 246C116 262 124 270 132 274L188 274C196 270 204 262 208 246C212 254 216 262 228 268C246 220 242 160 218 116Z" fill={hair} />}
      {/* legs and feet */}
      <path d="M128 304C124 336 126 360 128 384L154 384C156 360 158 340 160 322C162 340 164 360 166 384L192 384C194 360 196 336 192 304Z" fill={legs} />
      <path d="M160 322C162 340 164 360 166 384L192 384C194 360 196 336 192 304Z" {...shade} />
      {!icons.boots && <path d="M126 378C114 386 108 396 112 406H155V378ZM194 378C206 386 212 396 208 406H165V378Z" fill={detail} />}
      {/* arms */}
      <path d="M118 214C94 222 78 246 70 276L88 290C98 270 112 256 126 250Z" fill={skin} />
      <path d="M202 214C226 222 242 246 250 276L232 290C222 270 208 256 194 250Z" fill={skin} />
      <path d="M202 214C226 222 242 246 250 276L240 283C230 258 214 244 197 238Z" {...shade} />
      <path d="M144 188h32v24C168 222 152 222 144 212Z" fill={skin} />
      {/* tunic */}
      <path d={BODY[sex]} fill={main} stroke="none" />
      <g clipPath={`url(#${id}-b)`} stroke="none">
        <path d="M106 200H214V236C190 226 176 236 160 250C144 236 130 226 106 236Z" fill={trim} />
        <path d="M176 200H220V330H168C182 290 186 250 176 200Z" {...shade} />
      </g>
      <path d="M144 206C150 216 170 216 176 206L172 200H148Z" fill={skin} stroke="none" />
      <path d={BODY[sex]} fill="none" />
      {!icons.belt && <path d="M125 298C146 308 174 308 195 298L196 312C174 322 146 322 124 312Z" fill={detail} />}
      <path d="M108 210C92 212 84 224 84 238C98 238 114 236 122 228C120 218 116 212 108 210ZM212 210C228 212 236 224 236 238C222 238 206 236 198 228C200 218 204 212 212 210Z" fill={detail} />
      {wear("belt")}
      {wear("boots")}
      {wear("amulet")}
      {/* head */}
      <path d={FACE} fill={skin} />
      <g clipPath={`url(#${id}-f)`}>
        <path d="M186 60H230V210H150C190 196 206 150 186 60Z" {...shade} />
        <path d="M90 100H230V128C190 116 130 116 90 134Z" {...shade} />
      </g>
      <path d={FACE} fill="none" />
      <Eye x={136} look={2} />
      <Eye x={184} look={-2} />
      <path d={f ? "M118 128L148 130M202 128L172 130" : "M118 126L148 134M202 126L172 134"} fill="none" strokeWidth={f ? 4 : 7} />
      <path d="M158 160q3 6 6 0M147 178C154 183 166 183 174 176" fill="none" strokeWidth={3.2} />
      <path d={HAIR[sex]} fill={hair} stroke="none" />
      <g clipPath={`url(#${id}-h)`} stroke="none">
        <path d="M190 20C220 60 220 100 206 140H250V20Z" {...shade} />
        <path d="M104 84C116 62 140 56 158 58C138 64 122 76 112 96Z" fill="#fff" opacity={0.22} />
      </g>
      <path d={HAIR[sex]} fill="none" />
      {wear("hat")}
      <path d="M258 274C258 264 248 260 238 262C226 264 222 276 226 288C230 298 246 300 254 292C258 288 259 280 258 274Z" fill={skin} />
      {wear("shield")}
      {wear("weapon")}
      <path d="M62 274C62 264 72 260 82 262C94 264 98 276 94 288C90 298 74 300 66 292C62 288 61 280 62 274Z" fill={skin} />
      <path d="M66 278h12M66 286h12" strokeWidth={2.5} opacity={0.6} />
      {wear("pet")}
      {wear("mount")}
    </svg>
  );
}
