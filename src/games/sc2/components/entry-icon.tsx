import { cn } from "@/lib/utils";
import { RACE_BG, RACE_TEXT } from "@/games/sc2/components/marks";
import type { Sc2Entry } from "@/games/sc2/data/units";

/**
 * 1DIFF's own picture for a SC2 unit or building (the game's art is Blizzard's, so each entry gets a drawn badge):
 * a silhouette that tells its role (worker, ground, massive, caster, air, base, supply, gas, defense, production)
 * on the race colour, with the first letters of its name underneath.
 */
type Shape =
  | "worker" | "ground" | "massive" | "caster" | "air" | "base" | "supply" | "gas" | "defense" | "production"
  | "tank" | "walker" | "mine" | "capital" | "bug" | "beast" | "serpent" | "flyer" | "egg" | "tower" | "tech" | "crystal" | "overlord" | "disk";

const BASES = new Set(["centre-de-commandement", "centre-orbital", "forteresse-planetaire", "nexus", "couveuse", "terrier", "ruche"]);
const SUPPLY = new Set(["depot-de-ravitaillement", "pylone"]);
const GAS = new Set(["raffinerie", "assimilateur", "extracteur"]);
const WORKERS = new Set(["scv", "probe", "sonde", "drone", "mule"]);

/** Units and buildings with a silhouette of their own (the others fall back on their role below). */
const SPECIAL: Record<string, Shape> = {
  "tank-de-siege": "tank", cyclone: "tank", hellbat: "tank", tourmenteur: "tank",
  thor: "walker", colosse: "walker", immortel: "walker", disrupteur: "disk", sentinelle: "ground",
  "mine-veuve": "mine", chancre: "mine", essaimeur: "beast",
  croiseur: "capital", "porte-nefs": "capital", "vaisseau-mere": "capital", tempete: "capital", "seigneur-vermine": "capital",
  zergling: "bug", cafard: "bug", saccageur: "bug", ultralisk: "beast", hydralisk: "serpent", rodeur: "bug", infestateur: "serpent", vipere: "serpent",
  mutalisk: "flyer", corrupteur: "flyer", banshee: "flyer", viking: "flyer", liberateur: "flyer", phenix: "flyer", oracle: "flyer", "rayon-du-vide": "flyer", medivac: "flyer", corbeau: "flyer", "prisme-de-transfert": "flyer", observateur: "disk",
  overlord: "overlord", overseer: "overlord", larve: "egg",
  bunker: "tower", "tourelle-lance-missiles": "tower", "tour-de-detection": "tower", "canon-a-photons": "tower", "rampant-epineux": "tower", "rampant-a-spores": "tower", "batterie-de-boucliers": "tower",
  pylone: "crystal", "sanctuaire-noir": "crystal", "archives-templieres": "crystal", "conseil-du-crepuscule": "crystal", "balise-de-flotte": "crystal",
  arsenal: "tech", "baie-d-ingenierie": "tech", "noyau-cybernetique": "tech", forge: "tech", "chambre-d-evolution": "tech", "academie-fantome": "tech", "coeur-de-fusion": "tech", "baie-robotique": "tech", "fosse-d-infestation": "tech",
};

export function shapeOf(e: Pick<Sc2Entry, "id" | "kind" | "flying" | "attributes" | "weapons" | "key">): Shape {
  if (SPECIAL[e.id]) return SPECIAL[e.id];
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
    case "tank":
      return (
        <>
          <rect x="2.5" y="14" width="19" height="6" rx="3" {...p} />
          <path d="M6 14v-3h9v3z" {...p} />
          <path d="M14 12.5 22 9" {...s} />
        </>
      );
    case "walker":
      return (
        <>
          <rect x="7" y="3" width="10" height="9" rx="2" {...p} />
          <path d="M8 12 5 21M16 12l3 9M3 7l4 3M21 7l-4 3" {...s} />
        </>
      );
    case "mine":
      return (
        <>
          <circle cx="12" cy="13" r="6" {...p} />
          <path d="M12 2v4M4 13H1M23 13h-3M5 6l2.5 2.5M19 6l-2.5 2.5" {...s} />
        </>
      );
    case "capital":
      return <path d="M2 12 8 8h8l6 4-6 4H8zM8 8V4M16 8V4M8 16v4M16 16v4" {...p} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />;
    case "bug":
      return (
        <>
          <ellipse cx="12" cy="13" rx="4.5" ry="6.5" {...p} />
          <path d="M7.5 9 3 6M7.5 13H2M7.5 17 3 20M16.5 9 21 6M16.5 13h5M16.5 17l4.5 3M12 6.5V3" {...s} />
        </>
      );
    case "beast":
      return (
        <>
          <path d="M3 17c0-6 4-9 9-9s9 3 9 9z" {...p} />
          <path d="M6 9 4 4M18 9l2-5" {...s} />
          <path d="M6 17v4M18 17v4" {...s} />
        </>
      );
    case "serpent":
      return (
        <>
          <path d="M5 21c0-6 5-5 5-10S6 8 8 4" {...s} />
          <circle cx="16" cy="6" r="3.5" {...p} />
          <path d="M10 11c3 0 6 1 6 6" {...s} />
        </>
      );
    case "flyer":
      return (
        <>
          <path d="M12 4 14 14l8 4-10-1-10 1 8-4z" {...p} />
        </>
      );
    case "egg":
      return (
        <>
          <ellipse cx="12" cy="13" rx="6" ry="8" {...p} />
        </>
      );
    case "tower":
      return (
        <>
          <path d="M8 21V10l4-6 4 6v11z" {...p} />
          <path d="M5 21h14" {...s} />
        </>
      );
    case "tech":
      return (
        <>
          <rect x="3.5" y="9" width="17" height="12" rx="2" {...p} />
          <circle cx="12" cy="9" r="4.5" {...p} stroke="var(--card)" strokeWidth="1.5" />
          <path d="M12 2v3" {...s} />
        </>
      );
    case "crystal":
      return (
        <>
          <path d="M12 2 18 10 12 22 6 10z" {...p} />
          <path d="M12 2v20" stroke="var(--card)" strokeWidth="1.2" />
        </>
      );
    case "overlord":
      return (
        <>
          <ellipse cx="12" cy="10" rx="8" ry="6.5" {...p} />
          <path d="M8 15c0 4 1 6 1 6M12 16v5M16 15c0 4-1 6-1 6" {...s} />
        </>
      );
    case "disk":
      return (
        <>
          <ellipse cx="12" cy="12" rx="9" ry="4.5" {...p} />
          <circle cx="12" cy="12" r="2" fill="var(--card)" />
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
