/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

/** Riot's own crest of each tier (Community Dragon): Gold has a gold crest, and so on. */
const TIERS = ["iron", "bronze", "silver", "gold", "platinum", "emerald", "diamond", "master", "grandmaster", "challenger"] as const;
const CREST = "https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/ranked-mini-crests";

export const isTier = (t: string): boolean => (TIERS as readonly string[]).includes(t.toLowerCase());

export function RankEmblem({ tier, size = 64, className }: { tier: string; size?: number; className?: string }) {
  if (!isTier(tier)) return null;
  return (
    <img
      src={`${CREST}/${tier.toLowerCase()}.png`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className={cn("shrink-0 object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}
