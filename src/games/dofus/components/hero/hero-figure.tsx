import type { ReactNode } from "react";
import { lookOf } from "../../look";
import type { SlotId } from "../../model";
import { INK } from "./parts";
import { Sacrieur } from "./sacrieur";
import type { HeroProps } from "./types";

/** The classes that have their own drawing. */
export const HEROES: Record<string, (p: HeroProps) => ReactNode> = { sacrieur: Sacrieur };

/** Where a worn picture is laid: centre, size, mirrored or not (a weapon's picture has its handle down-left). */
const AT: Partial<Record<SlotId, [x: number, y: number, size: number, mirror?: boolean]>> = {
  amulet: [200, 206, 44], hat: [199, 80, 116], shield: [312, 300, 104], weapon: [46, 254, 160, true], pet: [336, 420, 84], mount: [336, 412, 100],
};

export function HeroFigure({ cls, sex, icons, tint, bow, label, className }: { cls: string; sex: "m" | "f"; icons: Partial<Record<SlotId, string>>; tint: HeroProps["tint"]; /** A bow is held by its middle, other weapons by the end. */ bow?: boolean; label: string; className?: string }) {
  const Hero = HEROES[cls];
  const worn = (slot: SlotId): ReactNode => {
    const at: (typeof AT)[SlotId] = slot === "weapon" && bow ? [80, 294, 170, true] : AT[slot];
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
    <svg viewBox="-30 28 420 444" role="img" aria-label={label} className={className} fill="none" stroke="none" strokeWidth={3.2} strokeLinejoin="round" strokeLinecap="round" color={INK}>
      <ellipse cx={204} cy={448} rx={128} ry={14} fill="#000" opacity={0.3} />
      <Hero sex={sex} look={lookOf(cls, sex)} tint={tint} worn={worn} />
      {worn("pet")}
      {worn("mount")}
    </svg>
  );
}
