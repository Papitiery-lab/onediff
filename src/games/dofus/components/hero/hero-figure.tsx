"use client";

import { useId, type ReactNode } from "react";
import { lookOf } from "../../look";
import type { SlotId } from "../../model";
import type { Tint } from "./parts";
import { HEROES } from "./classes";
import { Rig, type HeroDef } from "./rig";
import * as S from "./shapes";
import { F, L, P } from "./parts";

/** Before a class is chosen: a plain adventurer. */
const NOBODY: HeroDef = {
  iris: "#5d6178", hair: { m: "short", f: "bob" }, mood: "calm", sleeve: (c) => c.main, glove: (c) => c.legs, boots: (c) => c.legs,
  torso: (c) => <><F d={S.ALL} c={c.main} /><F d={S.NECK} c={c.skin} /><L d="M182 186L200 216L218 186" c={c.detail} w={5} /></>,
  skirt: (c) => <P d={S.SKIRT} c={c.trim} />,
};
/** Where a worn picture is laid: centre and size. */
const AT: Partial<Record<SlotId, [x: number, y: number, size: number]>> = { hat: [199, 84, 112], shield: [306, 302, 108], pet: [336, 418, 88], mount: [330, 408, 112] };

/**
 * A class drawn by 1DIFF, wearing the hat, the cape and the shield of the build, with its pet or its mount beside it. The cape takes the
 * colours of the worn one (`tint`), the others are the pictures of the items.
 */
export function HeroFigure({ cls, sex, icons, tint, label, className }: { cls: string; sex: "m" | "f"; icons: Partial<Record<SlotId, string>>; tint?: Tint; label: string; className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const worn = (slot: SlotId): ReactNode => {
    const at = AT[slot];
    const src = icons[slot];
    if (!at || !src) return null;
    const [x, y, size] = at;
    // Keyed by the picture: a newly chosen item lands on the character instead of just appearing.
    return (
      <g key={slot + src} transform={`translate(${x} ${y})`}>
        <image href={src} x={-size / 2} y={-size / 2} width={size} height={size} className="motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-75 motion-safe:duration-300 [transform-box:fill-box] [transform-origin:center]" />
      </g>
    );
  };
  return (
    <svg viewBox="-10 14 410 452" role="img" aria-label={label} className={className} fill="none" strokeWidth={3.2} strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx={204} cy={448} rx={128} ry={14} fill="#000" opacity={0.3} />
      <Rig def={HEROES[cls] ?? NOBODY} sex={sex} look={lookOf(cls, sex)} cape={icons.cloak ? tint : undefined} worn={worn} id={id} />
      {worn("pet")}
      {worn("mount")}
    </svg>
  );
}
