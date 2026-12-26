"use client";

import { Suspense } from "react";
import { usePathname } from "@/i18n/navigation";
import { GameHalo } from "@/components/common/game-halo";
import { HomeDecor } from "@/components/common/home-decor";

// The homes have their own big hero (HeroBackdrop).
const HOMES = new Set(["/", "/dofus", "/aoe4", "/lol", "/sc2", "/pokemon-champions", "/tft", "/hots", "/dow4", "/wow", "/wow/forever"]);

/**
 * The common page template (mockup « Gabarit commun à toutes les pages »), behind every page title:
 * a glow of the game's colour behind the title. The big stacked "1" stays on the homes only: on data pages it
 * took the right third of the screen for nothing (UI/UX review, 13/12).
 */
function Backdrop() {
  const path = usePathname();
  // The homes carry their own marker: on phones the list links and buttons get a 40 px touch target there (globals.css, audit 23/12).
  if (HOMES.has(path)) return <span data-gamehome hidden />;
  return (
    <>
      {/* Marks a deep page: on wide screens the header band, the halo and the vertical margins shrink (globals.css, audit 22/12). */}
      <span data-deep hidden />
      <div aria-hidden className="deep-halo pointer-events-none absolute inset-x-[calc(50%-50vw)] top-0 -z-10 h-[170px] overflow-hidden">
        <GameHalo path={path} />
      </div>
    </>
  );
}

export function PageBackdrop() {
  return (
    <Suspense fallback={null}>
      <Backdrop />
    </Suspense>
  );
}

function HomeOnly() {
  return HOMES.has(usePathname()) ? <HomeDecor sides /> : null;
}

/** The floating "1"s and sparkles of the game layouts, on each game's home only (UI/UX review, 13/12: noise on data pages). */
export function HomeOnlyDecor() {
  return (
    <Suspense fallback={null}>
      <HomeOnly />
    </Suspense>
  );
}
