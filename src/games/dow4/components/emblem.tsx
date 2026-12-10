import type { FactionId } from "@/games/dow4/data";

/**
 * An original emblem for each faction (bastion shield, crude jaw with tusks, obelisk, cog), drawn by 1DIFF to evoke its spirit.
 * They are not the official symbols of the game or of its licence holder.
 * The colour comes from `currentColor`.
 */
export function Emblem({ faction, className }: { faction: FactionId; className?: string }) {
  const common = { viewBox: "0 0 64 64", "aria-hidden": true, className } as const;
  switch (faction) {
    case "sm":
      return (
        <svg {...common} fill="currentColor" fillRule="evenodd"><path d="M32 4l22 9v21c0 12-9 22-22 26C19 56 10 46 10 34V13zM32 14L19 20v13c0 8 5 14 13 18 8-4 13-10 13-18V20zM32 24l5 6-5 10-5-10z" /></svg>
      );
    case "ork":
      return (
        <svg {...common} fill="currentColor" fillRule="evenodd"><path d="M8 30l10-8 6 8 8-6 8 6 6-8 10 8-4 16-10 8H22L12 46zM14 29L8 8l16 14zM50 29l6-21-16 14zM20 44l4-6 4 6 4-6 4 6 4-6 4 6v3H20z" /></svg>
      );
    case "nec":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round"><path d="M23 59l4-53h10l4 53z" /><path d="M32 14v22M26 44h12M27 50h10M18 59h28" /><path d="M32 22a3 3 0 1 0 .01 0z" /></svg>
      );
    default:
      return (
        <svg {...common} fill="currentColor" fillRule="evenodd"><path d="M28 2h8v11h-8z" transform="rotate(0 32 32)"/><path d="M28 2h8v11h-8z" transform="rotate(60 32 32)"/><path d="M28 2h8v11h-8z" transform="rotate(120 32 32)"/><path d="M28 2h8v11h-8z" transform="rotate(180 32 32)"/><path d="M28 2h8v11h-8z" transform="rotate(240 32 32)"/><path d="M28 2h8v11h-8z" transform="rotate(300 32 32)"/><circle cx="32" cy="32" r="17" fill="none" stroke="currentColor" strokeWidth="4" /><circle cx="32" cy="32" r="7" /><path d="M32 18v6M32 40v6M18 32h6M40 32h6" stroke="currentColor" strokeWidth="2.5" /></svg>
      );
  }
}
