import { GameHalo } from "@/components/common/game-halo";
import { OneMark } from "@/components/common/one-mark";

/**
 * Behind a home hero: a glow of the game's colour and the big stacked "1" of the logo, against the right
 * edge of the hero and faded towards the bottom (the dot grid is on every page, see .site-dots).
 * `short`: a low hero, the "1" goes further down to stay whole. Its parent needs `relative isolate`. One per screen.
 */
export function HeroBackdrop({ game = "", short = false }: { game?: string; short?: boolean }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-[calc(50%-50vw)] -top-28 -z-10 overflow-hidden ${short ? "bottom-[-9rem]" : "bottom-[-4rem]"}`}>
      <GameHalo path={game} />
      <OneMark className="absolute right-[max(1rem,calc(50vw-32rem))] bottom-0 h-[270px] w-auto max-lg:hidden" />
    </div>
  );
}
