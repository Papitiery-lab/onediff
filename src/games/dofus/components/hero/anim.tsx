import type { ReactNode } from "react";

/** The moves a drawing can play. `idle` loops, the others play once and come back to rest. */
export type HeroAnim = "none" | "idle" | "attack" | "hit";
/** How a class strikes: a slam from above, a thrust forward, or a frenzy of quick blows. */
export type Strike = "slam" | "thrust" | "frenzy" | "cast" | "shoot";
export const STRIKE_OF: Record<string, Strike> = {
  forgelance: "thrust", sacrieur: "frenzy", sram: "frenzy", zobal: "frenzy", ouginak: "frenzy",
  feca: "cast", osamodas: "cast", xelor: "cast", eniripsa: "cast", sadida: "cast", steamer: "cast", eliotrope: "cast", huppermage: "cast", bellaphone: "cast",
  cra: "shoot", roublard: "shoot",
};
/** How long each one-shot move lasts, so that a screen can chain them. */
export const ANIM_MS = { slam: 900, thrust: 800, frenzy: 1000, cast: 900, shoot: 800, hit: 700 } as const;

/**
 * A group that turns or moves around a joint. The joint is where the animated group sits, so the CSS keyframes only need to say
 * "rotate" and never a transform origin (which differs between browsers for SVG).
 */
export function Pivot({ x, y, k, children }: { x: number; y: number; k: string; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`hf-${k}`}>
        <g transform={`translate(${-x} ${-y})`}>{children}</g>
      </g>
    </g>
  );
}

/** The streak left in the air by a blow, drawn only while a class strikes. */
export function Streak({ strike }: { strike: Strike }) {
  const fx = {
    slam: { d: "M107 57A150 150 0 0 1 273 294", c: "#ffb35a", w: 16 },
    thrust: { d: "M246 256L398 246M258 288L384 292M252 226L380 208", c: "#9fd8ff", w: 8 },
    frenzy: { d: "M226 112L336 330M338 120L232 336", c: "#ff5d6c", w: 11 },
    cast: { d: "M330 118A62 62 0 1 1 329.9 118M296 150L352 118M308 190L376 190M296 232L352 262", c: "#b39bff", w: 7 },
    shoot: { d: "M262 248L398 248M262 258L398 258M262 268L398 268", c: "#ffe28a", w: 4 },
  }[strike];
  return (
    <g className="hf-fx" pointerEvents="none">
      <path d={fx.d} stroke={fx.c} strokeWidth={fx.w * 1.8} opacity={0.35} pathLength={1} />
      <path d={fx.d} stroke={fx.c} strokeWidth={fx.w} pathLength={1} />
      <path d={fx.d} stroke="#fff" strokeWidth={fx.w * 0.35} pathLength={1} />
    </g>
  );
}

/**
 * Every move of the drawings. Rotations are in degrees clockwise; the left arm (the one that holds the sign of the class) strikes, the
 * right arm (the shield) balances. All of it stops for people who asked their system for less motion.
 */
export const HERO_CSS = `
svg.hf .hf-fx { opacity: 0; stroke-dasharray: .62 1; stroke-dashoffset: .62; fill: none; stroke-linecap: round; }
@media (prefers-reduced-motion: no-preference) {
  svg.hf { --e: cubic-bezier(.3,.7,.3,1); }
  svg.hf [class^="hf-"] { transform-origin: 0 0; }

  /* Idle: breathing, a head that follows a beat later, arms that hang loose. */
  svg.hf[data-anim="idle"] .hf-upper { animation: hf-breath 3.2s ease-in-out infinite alternate; }
  svg.hf[data-anim="idle"] .hf-head { animation: hf-nod 3.2s ease-in-out .25s infinite alternate; }
  svg.hf[data-anim="idle"] .hf-armL { animation: hf-sway 3.2s ease-in-out .1s infinite alternate; }
  svg.hf[data-anim="idle"] .hf-armR { animation: hf-sway-r 3.2s ease-in-out .1s infinite alternate; }
  @keyframes hf-breath { from { transform: translate(0,0) scale(1,1); } to { transform: translate(0,-2.5px) scale(1,1.014); } }
  @keyframes hf-nod { from { transform: translate(0,0) rotate(0deg); } to { transform: translate(0,-1.5px) rotate(-1.4deg); } }
  @keyframes hf-sway { from { transform: rotate(-1.6deg); } to { transform: rotate(2deg); } }
  @keyframes hf-sway-r { from { transform: rotate(1.6deg); } to { transform: rotate(-2deg); } }

  /* Hit: thrown back, head and arms lag behind, a flash of red. */
  svg.hf[data-anim="hit"] .hf-all { animation: hf-flash .7s linear both; }
  svg.hf[data-anim="hit"] .hf-upper { animation: hf-recoil .7s var(--e) both; }
  svg.hf[data-anim="hit"] .hf-head { animation: hf-recoil-head .7s var(--e) both; }
  svg.hf[data-anim="hit"] .hf-armL { animation: hf-flail .7s var(--e) both; }
  svg.hf[data-anim="hit"] .hf-armR { animation: hf-flail-r .7s var(--e) both; }
  @keyframes hf-recoil { 0% { transform: none; } 18% { transform: translate(-17px,3px) rotate(-9deg); } 45% { transform: translate(-9px,1px) rotate(-4deg); } 70% { transform: translate(2px,0) rotate(1.5deg); } 100% { transform: none; } }
  @keyframes hf-recoil-head { 0% { transform: none; } 22% { transform: translate(-3px,2px) rotate(-15deg); } 50% { transform: rotate(-6deg); } 75% { transform: rotate(3deg); } 100% { transform: none; } }
  @keyframes hf-flail { 0% { transform: none; } 22% { transform: rotate(-34deg); } 55% { transform: rotate(8deg); } 100% { transform: none; } }
  @keyframes hf-flail-r { 0% { transform: none; } 22% { transform: rotate(32deg); } 55% { transform: rotate(-8deg); } 100% { transform: none; } }
  @keyframes hf-flash { 0%,100% { filter: none; } 12%,30% { filter: brightness(1.9) sepia(1) saturate(5) hue-rotate(-40deg); } 45% { filter: brightness(1.2); } }

  /* Slam (Iop and by default): the arm goes up and back, then comes down over the head with the body behind it. */
  svg.hf[data-anim="attack"][data-strike="slam"] .hf-upper { animation: hf-slam-body .9s var(--e) both; }
  svg.hf[data-anim="attack"][data-strike="slam"] .hf-head { animation: hf-slam-head .9s var(--e) both; }
  svg.hf[data-anim="attack"][data-strike="slam"] .hf-armL { animation: hf-slam-arm .9s cubic-bezier(.5,0,.3,1) both; }
  svg.hf[data-anim="attack"][data-strike="slam"] .hf-wrist { animation: hf-slam-wrist .9s cubic-bezier(.5,0,.3,1) both; }
  svg.hf[data-anim="attack"][data-strike="slam"] .hf-armR { animation: hf-slam-bal .9s var(--e) both; }
  svg.hf[data-anim="attack"][data-strike="slam"] .hf-fx { animation: hf-streak .5s .46s ease-out both; }
  @keyframes hf-slam-body { 0% { transform: none; } 32% { transform: translate(-7px,2px) rotate(-8deg) scale(1,.98); } 52% { transform: translate(16px,5px) rotate(10deg) scale(1,.97); } 72% { transform: translate(10px,3px) rotate(5deg); } 100% { transform: none; } }
  @keyframes hf-slam-head { 0% { transform: none; } 32% { transform: rotate(7deg); } 52% { transform: translate(4px,3px) rotate(-6deg); } 100% { transform: none; } }
  @keyframes hf-slam-arm { 0% { transform: none; } 32% { transform: rotate(112deg); } 40% { transform: rotate(116deg); } 54% { transform: rotate(262deg); } 66% { transform: rotate(284deg); } 100% { transform: rotate(360deg); } }
  @keyframes hf-slam-wrist { 0% { transform: none; } 32% { transform: rotate(-104deg); } 40% { transform: rotate(-108deg); } 54% { transform: rotate(-150deg); } 66% { transform: rotate(-140deg); } 100% { transform: rotate(0deg); } }
  @keyframes hf-slam-bal { 0% { transform: none; } 32% { transform: rotate(-20deg); } 54% { transform: rotate(14deg); } 100% { transform: none; } }

  /* Thrust (Forgelance): pulled back low, then driven forward in one line. */
  svg.hf[data-anim="attack"]:is([data-strike="thrust"],[data-strike="shoot"]) .hf-upper { animation: hf-thrust-body .8s var(--e) both; }
  svg.hf[data-anim="attack"]:is([data-strike="thrust"],[data-strike="shoot"]) .hf-head { animation: hf-thrust-head .8s var(--e) both; }
  svg.hf[data-anim="attack"]:is([data-strike="thrust"],[data-strike="shoot"]) .hf-armL { animation: hf-thrust-arm .8s cubic-bezier(.6,0,.2,1) both; }
  svg.hf[data-anim="attack"]:is([data-strike="thrust"],[data-strike="shoot"]) .hf-armR { animation: hf-thrust-bal .8s var(--e) both; }
  svg.hf[data-anim="attack"]:is([data-strike="thrust"],[data-strike="shoot"]) .hf-fx { animation: hf-streak .4s .36s ease-out both; }
  @keyframes hf-thrust-body { 0% { transform: none; } 34% { transform: translate(-12px,7px) rotate(-7deg) scale(1,.96); } 50% { transform: translate(30px,5px) rotate(11deg) scale(1,.97); } 75% { transform: translate(20px,3px) rotate(6deg); } 100% { transform: none; } }
  @keyframes hf-thrust-head { 0% { transform: none; } 34% { transform: rotate(6deg); } 50% { transform: translate(5px,2px) rotate(-7deg); } 100% { transform: none; } }
  @keyframes hf-thrust-arm { 0% { transform: none; } 34% { transform: rotate(46deg); } 50% { transform: rotate(-104deg); } 78% { transform: rotate(-100deg); } 100% { transform: none; } }
  @keyframes hf-thrust-bal { 0% { transform: none; } 34% { transform: rotate(14deg); } 50% { transform: rotate(-22deg); } 100% { transform: none; } }

  /* Cast (casters): both hands rise, the free one reaches forward and a burst leaves the fingers. */
  svg.hf[data-anim="attack"][data-strike="cast"] .hf-upper { animation: hf-cast-body .9s var(--e) both; }
  svg.hf[data-anim="attack"][data-strike="cast"] .hf-head { animation: hf-cast-head .9s var(--e) both; }
  svg.hf[data-anim="attack"][data-strike="cast"] .hf-armL { animation: hf-cast-arm .9s cubic-bezier(.5,0,.3,1) both; }
  svg.hf[data-anim="attack"][data-strike="cast"] .hf-armR { animation: hf-cast-armr .9s var(--e) both; }
  svg.hf[data-anim="attack"][data-strike="cast"] .hf-fx { animation: hf-streak .55s .42s ease-out both; }
  @keyframes hf-cast-body { 0% { transform: none; } 32% { transform: translate(-6px,2px) rotate(-6deg); } 52% { transform: translate(8px,2px) rotate(6deg); } 80% { transform: translate(4px,0) rotate(3deg); } 100% { transform: none; } }
  @keyframes hf-cast-head { 0% { transform: none; } 32% { transform: rotate(-6deg); } 52% { transform: rotate(-3deg); } 100% { transform: none; } }
  @keyframes hf-cast-arm { 0% { transform: none; } 30% { transform: rotate(64deg); } 52% { transform: rotate(206deg); } 80% { transform: rotate(206deg); } 100% { transform: rotate(360deg); } }
  @keyframes hf-cast-armr { 0% { transform: none; } 30% { transform: rotate(-46deg); } 52% { transform: rotate(-82deg); } 80% { transform: rotate(-82deg); } 100% { transform: none; } }

  /* Frenzy (Sacrieur): both arms in quick turns, the whole body shaking with rage and pain. */
  svg.hf[data-anim="attack"][data-strike="frenzy"] .hf-all { animation: hf-rage 1s linear both; }
  svg.hf[data-anim="attack"][data-strike="frenzy"] .hf-upper { animation: hf-frenzy-body 1s var(--e) both; }
  svg.hf[data-anim="attack"][data-strike="frenzy"] .hf-head { animation: hf-frenzy-head 1s var(--e) both; }
  svg.hf[data-anim="attack"][data-strike="frenzy"] .hf-armL { animation: hf-frenzy-l 1s ease-in-out both; }
  svg.hf[data-anim="attack"][data-strike="frenzy"] .hf-armR { animation: hf-frenzy-r 1s ease-in-out both; }
  svg.hf[data-anim="attack"][data-strike="frenzy"] .hf-fx { animation: hf-streak .55s .3s ease-out both; }
  @keyframes hf-frenzy-body { 0% { transform: none; } 20% { transform: translate(-6px,3px) rotate(-6deg); } 38% { transform: translate(14px,3px) rotate(8deg); } 58% { transform: translate(-3px,3px) rotate(-5deg); } 76% { transform: translate(14px,3px) rotate(8deg); } 100% { transform: none; } }
  @keyframes hf-frenzy-head { 0% { transform: none; } 38% { transform: rotate(-9deg); } 76% { transform: rotate(-9deg); } 100% { transform: none; } }
  @keyframes hf-frenzy-l { 0% { transform: none; } 20% { transform: rotate(98deg); } 38% { transform: rotate(-70deg); } 58% { transform: rotate(98deg); } 76% { transform: rotate(-70deg); } 100% { transform: none; } }
  @keyframes hf-frenzy-r { 0% { transform: none; } 20% { transform: rotate(-60deg); } 38% { transform: rotate(80deg); } 58% { transform: rotate(-60deg); } 76% { transform: rotate(80deg); } 100% { transform: none; } }
  @keyframes hf-rage { 0%,100% { filter: none; } 20%,80% { filter: drop-shadow(0 0 7px #ff2a4a) saturate(1.25); } }

  @keyframes hf-streak { 0% { opacity: 1; stroke-dashoffset: .62; } 70% { opacity: 1; } 100% { opacity: 0; stroke-dashoffset: -1; } }
}
`;
