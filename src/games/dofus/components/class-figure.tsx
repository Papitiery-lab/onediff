"use client";

import { useState } from "react";
import { ART_HOLDS, officialArt } from "../look";
import type { SlotId } from "../model";
import { HeroFigure } from "./hero/hero-figure";

type FigureProps = { cls: string; sex: "m" | "f"; icons: Partial<Record<SlotId, string>>; label: string; className?: string; /** Breathes and answers a click with a blow then a hit (our drawing only). */ alive?: boolean };

/** What shows on the character, the rest stays in its place around it (Martin's choice): hat, cape, shield, and the pet or mount beside it. */
const SHOWN: SlotId[] = ["hat", "cloak", "shield", "pet", "mount"];

/** The character of a class: Ankama's picture when we may show one, else (switch off, class without one, picture that fails) our own drawing. */
export function ClassFigure({ icons: all, alive, ...props }: FigureProps) {
  const icons = Object.fromEntries(SHOWN.flatMap((s) => (all[s] ? [[s, all[s]]] : []))) as FigureProps["icons"];
  const art = officialArt(props.cls, props.sex);
  const [failed, setFailed] = useState("");
  const hold = ART_HOLDS[props.cls]?.[props.sex];
  if (!art || !hold || failed === art.src) return <HeroFigure {...props} icons={icons} interactive={alive} />;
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
