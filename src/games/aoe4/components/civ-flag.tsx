import { CIVS, isCivCode } from "@/games/aoe4/aoe4guides/civs";
import { cn } from "@/lib/utils";

/** Path of a civilization flag (aoe4world slug, e.g. "english"), served from public/aoe4/flags. */
export const flagSrc = (slug: string) => `/aoe4/flags/${slug}.png`;

/** A civilization flag from an aoe4guides code ("FRE"); the name is in alt and title. Flags are 104×56. */
export function CivFlag({ code, className }: { code?: string; className?: string }) {
  if (!isCivCode(code)) return null;
  const civ = CIVS[code];
  return (
    // Tiny static image; next/image would add nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={flagSrc(civ.slug)}
      alt={civ.label}
      title={civ.label}
      width={104}
      height={56}
      loading="lazy"
      className={cn("inline-block h-5 w-auto shrink-0 [image-rendering:auto]", className)}
    />
  );
}
