"use client";

import { Suspense } from "react";
import { usePathname } from "@/i18n/navigation";
import { GameHalo } from "@/components/common/game-halo";
import { OneMark } from "@/components/common/one-mark";

// The homes have their own big hero (HeroBackdrop).
const HOMES = new Set(["/", "/aoe4", "/lol", "/sc2", "/pokemon-champions", "/tft", "/hots", "/dow4", "/wow", "/wow/forever"]);
// Detail pages show the image of their subject instead of the "1" (unit, civilisation, champion).
const SUBJECT = [/^\/aoe4\/encyclopedie\/[^/]+\/[^/]+/, /^\/lol\/champions\/[^/]+/];

/**
 * The common page template (mockup « Gabarit commun à toutes les pages »), behind every page title:
 * a glow of the game's colour behind the title, and the small stacked "1" of the logo against the right
 * edge of the content, cut by the bottom of the band. Hidden on phones, where the glow alone stays.
 */
function Backdrop() {
  const path = usePathname();
  if (HOMES.has(path)) return null;
  const subject = SUBJECT.some((r) => r.test(path));
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-[calc(50%-50vw)] top-0 -z-10 h-[170px] overflow-hidden">
      <GameHalo path={path} />
      {!subject && (
        <OneMark className="one-mark-page absolute top-6 right-[max(1rem,calc(50vw-32rem))] h-[150px] w-auto max-md:hidden" />
      )}
    </div>
  );
}

export function PageBackdrop() {
  return (
    <Suspense fallback={null}>
      <Backdrop />
    </Suspense>
  );
}
