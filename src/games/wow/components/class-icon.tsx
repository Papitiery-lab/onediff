/* eslint-disable @next/next/no-img-element -- Blizzard CDN icons */
import { getClassIcons } from "@/games/wow/blizzard";

/** The icon of a class or of a specialization (specs win), at a given size. Falls back to nothing when the icons are unreachable. */
export async function ClassIcon({ cls, spec, size = 24, className = "" }: { cls: string; spec?: string | null; size?: number; className?: string }) {
  const icons = await getClassIcons();
  const url = (spec && icons?.specs[`${cls}|${spec}`]) || icons?.classes[cls];
  if (!url) return <span aria-hidden style={{ width: size, height: size }} className={`inline-block shrink-0 rounded-md bg-muted ${className}`} />;
  return <img src={url} alt="" width={size} height={size} className={`shrink-0 rounded-md ${className}`} loading="lazy" />;
}
