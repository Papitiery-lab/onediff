import { PVP_TIERS, pvpTier } from "@/games/wow/pvp-tier";

/** A small pixel shield for the tier of a PvP rating: its colour and the number of chevrons rise with the tier. Decorative, the name sits beside it. */
export function PvpTierBadge({ rating, label, size = 22 }: { rating: number; label: string; size?: number }) {
  const tier = pvpTier(rating);
  const c = PVP_TIERS[tier].color;
  return (
    <svg role="img" aria-label={label} viewBox="0 0 12 14" width={size} height={(size * 14) / 12} shapeRendering="crispEdges" className="shrink-0">
      <title>{label}</title>
      <path d="M1 1h10v7l-5 5-5-5z" fill={c} opacity={0.35} />
      <path d="M2 2h8v5.5L6 11.5 2 7.5z" fill={c} />
      {Array.from({ length: Math.min(tier, 3) }, (_, i) => (
        <path key={i} d={`M4 ${3 + i * 2}h1l1 1 1-1h1v1l-2 2-2-2z`} fill="#1b1209" />
      ))}
      {tier === 0 && <rect x="5" y="5" width="2" height="2" fill="#1b1209" />}
      {tier >= 4 && <path d="M5 1h2v1h-2z M3 0h1v1h-1z M8 0h1v1h-1z" fill={c} />}
    </svg>
  );
}
