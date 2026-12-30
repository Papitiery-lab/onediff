"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { lookOf } from "../../look";
import type { SlotId } from "../../model";
import tints from "../../data/cape-tints.json";
import { ANIM_MS, HERO_CSS, STRIKE_OF, Streak, type HeroAnim } from "./anim";
import { HEROES } from "./classes";
import { Rig, type HeroDef } from "./rig";
import * as S from "./shapes";
import { F, Gloss, L, P, shift, type Tint } from "./parts";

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
 * colours of the worn one, the others are the pictures of the items. This is the only door to these drawings.
 */
export function HeroFigure({ cls, sex, icons, label, className, anim = "none", interactive = false }: { cls: string; sex: "m" | "f"; icons: Partial<Record<SlotId, string>>; label: string; className?: string; /** `idle` breathes in a loop; `attack` and `hit` play once. To play one again, change the `key` of the figure. */ anim?: HeroAnim; /** Breathes, and answers a click or a key press with a blow, then with a hit, one after the other. */ interactive?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [play, setPlay] = useState({ n: 0, mode: "idle" as HeroAnim });
  useEffect(() => {
    if (play.mode === "idle") return;
    const t = setTimeout(() => setPlay((p) => ({ n: p.n, mode: "idle" })), play.mode === "hit" ? ANIM_MS.hit : ANIM_MS[STRIKE_OF[cls] ?? "slam"]);
    return () => clearTimeout(t);
  }, [play, cls]);
  const act = () => setPlay((p) => ({ n: p.n + 1, mode: p.n % 2 === 0 ? "attack" : "hit" }));
  const shown: HeroAnim = interactive ? play.mode : anim;
  const look = lookOf(cls, sex);
  const icon = icons.cloak?.match(/\/(\d+)-\d+\.png/)?.[1];
  const cape = icons.cloak ? ((tints as unknown as Record<string, Tint>)[icon ?? ""] ?? [look[2], shift(look[2], -0.45), look[4]]) : undefined;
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
  const bare = !icons.hat && !icons.shield && !icons.cloak;
  const strike = STRIKE_OF[cls] ?? "slam";
  return (
    // The class sign needs room on the left; without it the character comes closer.
    <svg viewBox={bare ? "-10 -14 410 480" : "42 -14 350 480"} key={interactive ? play.n : undefined} role={interactive ? "button" : "img"} tabIndex={interactive ? 0 : undefined} onClick={interactive ? act : undefined} onKeyDown={interactive ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } } : undefined} aria-label={label} className={className ? `hf ${className}` : "hf"} data-anim={shown} data-strike={strike} fill="none" strokeWidth={3.2} strokeLinejoin="round" strokeLinecap="round">
      <Gloss />
      {(interactive || anim !== "none") && <style>{HERO_CSS}</style>}
      <ellipse cx={204} cy={448} rx={128} ry={14} fill="#000" opacity={0.3} />
      <g className="hf-all">
        <Rig def={HEROES[cls] ?? NOBODY} sex={sex} look={look} cape={cape} worn={worn} bare={bare} id={id} />
      </g>
      {shown === "attack" && <Streak strike={strike} />}
      {worn("pet")}
      {worn("mount")}
    </svg>
  );
}
