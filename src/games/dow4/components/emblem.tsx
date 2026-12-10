import type { FactionId } from "@/games/dow4/data";

/**
 * The emblem of each faction, redrawn as a plain one-colour shape in the 1DIFF style (not the official artwork).
 * The colour comes from `currentColor`.
 */
export function Emblem({ faction, className }: { faction: FactionId; className?: string }) {
  const common = { viewBox: "0 0 64 64", "aria-hidden": true, className } as const;
  switch (faction) {
    case "sm":
      return (
        <svg {...common} fill="currentColor" fillRule="evenodd">
          <path d="M32 5C20 5 14 13 14 25l-3 11 7 16 8 5h12l8-5 7-16-3-11C50 13 44 5 32 5zM18 26l12 4 2-1 2 1 12-4-2 8H36l-4-1-4 1H20zM24 41h5v4h-5zm11 0h5v4h-5zM24 47h5v3h-5zm11 0h5v3h-5z" />
        </svg>
      );
    case "ork":
      return (
        <svg {...common} fill="currentColor" fillRule="evenodd">
          <path d="M12 8l38-3 5 24-6 8 1 22-12-3-10 2-11 1 1-22-7-8zM17 19l12 5-2 6-11-3zM47 19l-12 5 2 6 11-3zM32 31l4 8h-8zM17 43l6-4 3 6 4-6 4 6 3-6 6 4v3l-5 3-3-5-5 5-5-5-3 5-5-3z" />
        </svg>
      );
    case "nec":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round">
          <path d="M24 3h16l11 15-8 42H21L13 18z" />
          <circle cx="32" cy="29" r="6" />
          <path d="M32 35v20M20 29h6M38 29h6M26 14a6 6 0 0 0 12 0M32 8v8M23 20l4 4M41 20l-4 4M24 40l5-6M40 40l-5-6" />
        </svg>
      );
    default:
      return (
        <svg {...common} fill="currentColor" fillRule="evenodd">
          <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" strokeWidth={6} strokeDasharray="7 7.07" />
          <circle cx="32" cy="32" r="21" fill="none" stroke="currentColor" strokeWidth={3} />
          <path d="M32 13c-9 0-13 7-12 15 0 4 2 6 3 8v7h18v-7c1-2 3-4 3-8 1-8-3-15-12-15zM24 26a4 4 0 1 0 .01 0zM40 26a4 4 0 1 0 .01 0zM30 34h4l-2 5z" />
        </svg>
      );
  }
}
