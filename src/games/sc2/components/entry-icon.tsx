import { cn } from "@/lib/utils";
import { RACE_BG, RACE_TEXT } from "@/games/sc2/components/marks";
import type { Sc2Entry } from "@/games/sc2/data/units";

/**
 * 1DIFF's own picture for a SC2 unit or building (the game's art is Blizzard's, so each entry gets a drawn badge):
 * a silhouette that tells its role (worker, ground, massive, caster, air, base, supply, gas, defense, production)
 * on the race colour, with the first letters of its name underneath.
 */
type Shape = "worker" | "ground" | "massive" | "caster" | "air" | "base" | "supply" | "gas" | "defense" | "production";

const BASES = new Set(["centre-de-commandement", "centre-orbital", "forteresse-planetaire", "nexus", "couveuse", "terrier", "ruche"]);
const SUPPLY = new Set(["depot-de-ravitaillement", "pylone"]);
const GAS = new Set(["raffinerie", "assimilateur", "extracteur"]);
const WORKERS = new Set(["scv", "probe", "sonde", "drone", "mule"]);

export function shapeOf(e: Pick<Sc2Entry, "id" | "kind" | "flying" | "attributes" | "weapons" | "key">): Shape {
  if (e.kind === "building") {
    if (BASES.has(e.id)) return "base";
    if (SUPPLY.has(e.id)) return "supply";
    if (GAS.has(e.id)) return "gas";
    return e.weapons.length > 0 ? "defense" : "production";
  }
  if (WORKERS.has(e.id) || /^(SCV|Probe|Drone|MULE)$/i.test(e.key)) return "worker";
  if (e.flying) return "air";
  if (e.attributes.includes("Massive")) return "massive";
  if (e.attributes.includes("Psionic")) return "caster";
  return "ground";
}

function Glyph({ shape }: { shape: Shape }) {
  const p = { fill: "currentColor" } as const;
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;
  switch (shape) {
    case "worker":
      return (
        <>
          <circle cx="12" cy="7" r="3.5" {...p} />
          <path d="M6 20c0-4 2.5-6.5 6-6.5s6 2.5 6 6.5z" {...p} />
          <path d="M18.5 4.5 21 2" {...s} />
        </>
      );
    case "ground":
      return (
        <>
          <circle cx="12" cy="6" r="3" {...p} />
          <path d="M7 21v-6c0-3 2-5 5-5s5 2 5 5v6z" {...p} />
          <path d="M17 13l4-3" {...s} />
        </>
      );
    case "massive":
      return (
        <>
          <path d="M3 21V12l4-5h10l4 5v9z" {...p} />
          <path d="M8 3h8" {...s} />
        </>
      );
    case "caster":
      return (
        <>
          <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" {...p} />
        </>
      );
    case "air":
      return <path d="M12 3l9 17-9-4-9 4z" {...p} />;
    case "base":
      return (
        <>
          <path d="M3 21v-9l9-8 9 8v9z" {...p} />
          <path d="M9 21v-6h6v6" stroke="var(--card)" strokeWidth="2" fill="none" />
        </>
      );
    case "supply":
      return (
        <>
          <rect x="4" y="9" width="16" height="12" rx="1.5" {...p} />
          <path d="M8 9V5h8v4" {...s} />
        </>
      );
    case "gas":
      return (
        <>
          <path d="M12 2c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" {...p} />
        </>
      );
    case "defense":
      return (
        <>
          <path d="M12 2l9 4v6c0 5-4 8.5-9 10-5-1.5-9-5-9-10V6z" {...p} />
          <path d="M12 8v6M9 11h6" stroke="var(--card)" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    default:
      return (
        <>
          <path d="M3 21V10l5 3V8l5 3V6l8 4v11z" {...p} />
        </>
      );
  }
}

/** "Siege Tank" → "ST", "Marine" → "MA". */
const initials = (name: string) => {
  const w = name.replace(/[^\p{L}\p{N} '-]/gu, "").split(/[\s'-]+/).filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[1][0] : name.slice(0, 2)).toUpperCase();
};

export function EntryIcon({ entry, name, className }: { entry: Sc2Entry; name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("relative inline-grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl ring-1", RACE_BG[entry.race], RACE_TEXT[entry.race], className)}
    >
      <svg viewBox="0 0 24 24" className="size-[62%] -translate-y-[8%]">
        <Glyph shape={shapeOf(entry)} />
      </svg>
      <span className="absolute inset-x-0 bottom-0.5 text-center font-mono text-[max(0.55em,11px)] leading-none font-bold tracking-wide">{initials(name)}</span>
    </span>
  );
}
