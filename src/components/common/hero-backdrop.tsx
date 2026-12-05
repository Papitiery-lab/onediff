/**
 * Behind a home hero: the 1DIFF dot grid and the big pixel "1" of the logo on the right,
 * cut by the edge of the screen. Its parent needs `relative isolate`. One per screen.
 */
export function HeroBackdrop({ one = true }: { one?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-[calc(50%-50vw)] -top-28 bottom-[-4rem] -z-10 overflow-hidden">
      <div className="pixel-dots absolute inset-0" />
      {one && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/brand/1diff-un-nuit.svg"
          alt=""
          width={332}
          height={420}
          className="big-one absolute top-32 right-[-48px] h-[420px] w-auto max-sm:hidden sm:top-32"
        />
      )}
    </div>
  );
}
