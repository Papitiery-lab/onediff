import { getClassIcons } from "@/games/wow/blizzard";
import { classIconUrl, initials, specIconUrl } from "@/games/wow/spec-icons";
import { IconImg } from "@/games/wow/components/icon-img";

/** The icon of a class or of a specialization (specs win), at a given size. Blizzard API first, then the public icon CDN, then a badge with initials. */
export async function ClassIcon({ cls, spec, size = 24, className = "" }: { cls: string; spec?: string | null; size?: number; className?: string }) {
  const icons = await getClassIcons();
  const url = (spec && (icons?.specs[`${cls}|${spec}`] ?? specIconUrl(cls, spec))) || icons?.classes[cls] || classIconUrl(cls) || null;
  return <IconImg src={url} label={spec ? `${spec} ${cls}` : cls} short={initials(spec, cls)} size={size} className={className} />;
}
