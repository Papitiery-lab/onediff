/**
 * Behind a home hero: the big pixel "1" of the logo, anchored bottom right and cut by the edge of the screen
 * (the dot grid is on every page, see .site-dots). `short`: a low hero, the "1" goes further down to stay whole. Its parent needs `relative isolate`. One per screen.
 */
export function HeroBackdrop({ one = true, short = false }: { one?: boolean; short?: boolean }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-[calc(50%-50vw)] -top-28 -z-10 overflow-hidden ${short ? "bottom-[-9rem]" : "bottom-[-4rem]"}`}>
      {one && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/brand/1diff-un-nuit.svg"
          alt=""
          width={332}
          height={420}
          className="big-one absolute right-[-40px] bottom-0 h-[270px] w-auto max-lg:hidden"
        />
      )}
    </div>
  );
}
