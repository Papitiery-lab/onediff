/**
 * On a detail page (unit, civilisation), the image of its subject takes the place of the "1" behind the
 * title: large, against the right edge of the content, faded towards the bottom. Decorative.
 */
export function SubjectBackdrop({ src }: { src: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-[calc(50%-50vw)] top-0 -z-10 h-[280px] overflow-hidden max-md:hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="subject-mark absolute top-24 right-[max(1rem,calc(50vw-32rem))] h-[150px] w-auto max-w-[280px] object-contain" />
    </div>
  );
}
