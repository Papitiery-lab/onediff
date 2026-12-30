"use client";

import { useEffect, useState } from "react";
import { ART_HOLDS, figureUrl, officialArt, type FigureMove } from "../look";
import type { SlotId } from "../model";
import { HeroFigure } from "./hero/hero-figure";

type FigureProps = { cls: string; sex: "m" | "f"; icons: Partial<Record<SlotId, string>>; label: string; className?: string; /** Breathes and answers a click with a blow then a hit (our drawing only). */ alive?: boolean; /** A sharp still picture, no animation, no click (La Forge). */ still?: boolean; /** Drawn inside an SVG (the Poutch board): an HTML <img> does not show there, so an SVG <image> is used. */ inSvg?: boolean; /** With inSvg: which animation plays (rest, blow, hit). */ move?: "repos" | "attaque" | "coup" };

/** What shows on the character, the rest stays in its place around it (Martin's choice): hat, cape, shield, and the pet or mount beside it. */
const SHOWN: SlotId[] = ["hat", "cloak", "shield", "pet", "mount"];

/** How long a blow or a hit lasts before the character goes back to rest (the pictures are animated, they loop by themselves). */
const MOVE_MS: Record<"attaque" | "coup", number> = { attaque: 1300, coup: 1000 };

/** The real character of a class, rendered from the game: it rests, a click gives a blow, then a hit. Property of Ankama Games, credited where it shows. */
function RealFigure({ cls, sex, label, className, still, onFail }: { cls: string; sex: "m" | "f"; label: string; className?: string; still?: boolean; onFail: () => void }) {
  const [move, setMove] = useState<{ n: number; m: FigureMove }>({ n: 0, m: "repos" });
  useEffect(() => {
    if (move.m === "repos") return;
    const t = setTimeout(() => setMove((p) => ({ n: p.n, m: "repos" })), MOVE_MS[move.m as "attaque" | "coup"]);
    return () => clearTimeout(t);
  }, [move]);
  const src = figureUrl(cls, sex, still ? "fixe-hd" : move.m);
  if (!src) return null;
  if (still) return (
    // eslint-disable-next-line @next/next/no-img-element -- still WebP, served as is
    <img src={src} alt={label} onError={(e) => { if (e.currentTarget.src.endsWith("-fixe-hd.webp")) e.currentTarget.src = figureUrl(cls, sex, "fixe") ?? ""; else onFail(); }} draggable={false} className={`${className ?? ""} select-none object-contain`} />
  );
  const act = () => setMove((p) => ({ n: p.n + 1, m: p.n % 2 === 0 ? "attaque" : "coup" }));
  return (
    // eslint-disable-next-line @next/next/no-img-element -- animated WebP, served as is
    <img key={move.n + move.m} src={src} alt={label} role="button" tabIndex={0} onClick={act} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } }} onError={onFail} draggable={false} className={`${className ?? ""} cursor-pointer select-none object-contain`} />
  );
}

/** The same real character inside an SVG. If an animation file fails it goes back to rest, then to the still picture; only when all fail does the drawing take over, so the character never vanishes. */
function SvgFigure({ cls, sex, label, move, onFail }: { cls: string; sex: "m" | "f"; label: string; move: FigureMove; onFail: () => void }) {
  const [bad, setBad] = useState<string[]>([]);
  const src = ([move, "repos", "fixe"] as FigureMove[]).map((m) => figureUrl(cls, sex, m)).find((u): u is string => !!u && !bad.includes(u));
  useEffect(() => { if (!src) onFail(); }, [src, onFail]);
  if (!src) return null;
  return <image key={src} href={src} width="100%" height="100%" y={-3} preserveAspectRatio="xMidYMax meet" role="img" aria-label={label} onError={() => setBad((b) => [...b, src])} />;
}

/** The character of a class: Ankama's picture when we may show one, else (switch off, class without one, picture that fails) our own drawing. */
export function ClassFigure({ icons: all, alive, still, inSvg, move, ...props }: FigureProps) {
  const icons = Object.fromEntries(SHOWN.flatMap((s) => (all[s] ? [[s, all[s]]] : []))) as FigureProps["icons"];
  const [failed, setFailed] = useState("");
  const [noReal, setNoReal] = useState(false);
  // The real character, always (Martin, 30/12): worn items do not show on it (the real picture cannot wear them), they stay in their slots around it.
  // Our own drawing only takes over when the picture is missing or DOFUS_REAL_FIGURES is off.
  if (!noReal && inSvg && figureUrl(props.cls, props.sex)) return <SvgFigure cls={props.cls} sex={props.sex} label={props.label} move={move ?? "repos"} onFail={() => setNoReal(true)} />;
  if (!noReal && figureUrl(props.cls, props.sex)) return <RealFigure {...props} still={still} onFail={() => setNoReal(true)} />;
  const art = officialArt(props.cls, props.sex);
  const hold = ART_HOLDS[props.cls]?.[props.sex];
  if (!art || !hold || failed === art.src) return <HeroFigure {...props} icons={icons} interactive={alive && !still} />;
  const [headX, headY, handX, handY] = hold;
  const item = (slot: SlotId, x: number, y: number, size: number) =>
    icons[slot] && <image key={slot + icons[slot]} href={icons[slot]} x={x - size / 2} y={y - size / 2} width={size} height={size} />;
  const beside = props.sex === "f" ? 158 : 172;
  return (
    <svg viewBox={`-42 -14 256 ${art.height + 14}`} role="img" aria-label={props.label} className={props.className}>
      {item("cloak", headX + 2, 200, 214)}
      <svg width={art.width / 2} height={art.height} viewBox={art.viewBox}>
        <image key={art.src} href={art.src} width={art.width} height={art.height} onError={() => setFailed(art.src)} />
      </svg>
      {item("hat", headX, headY - 17, 84)}
      {item("shield", handX + 8, handY + 3, 68)}
      {item("pet", beside, 338, 62)}
      {item("mount", beside, 330, 80)}
    </svg>
  );
}
