import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Entry, FactionId } from "../codex";
import { Emblem } from "./emblem";

/**
 * Original artwork for every unit, commander and building: a faction-coloured plate with a silhouette drawn by 1DIFF
 * for its role (squad, blade, sniper, bike, tank, builder, titan, commander, tower, hangar...). Nothing here is taken
 * from the game or from its licence holder; each entry varies a little (squad size, marks) from a hash of its id.
 */

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const G = 72; // ground line of the 160 x 90 stage

/** One standing soldier. `x` is its centre, `h` its height. Faction changes the head and shoulders. */
function Soldier({ x, h = 36, f, gun = "rifle", hand }: { x: number; h?: number; f: FactionId; gun?: "rifle" | "blade" | "none" | "long"; hand?: ReactNode }) {
  const y0 = G - h;
  const w = f === "nec" ? 0.8 : f === "ork" ? 1.25 : 1;
  const body = [[-8, 9], [8, 9], [6, 24], [7, h], [1, h], [0, 27], [-1, h], [-7, h], [-6, 24]].map(([dx, dy]) => `${x + dx * w},${y0 + dy}`).join(" ");
  return (
    <g>
      <polygon points={body} />
      <circle cx={x} cy={y0 + 4} r={f === "ork" ? 5 : 4.2} />
      {f === "sm" && (<><circle cx={x - 8} cy={y0 + 10} r={4.6} /><circle cx={x + 8} cy={y0 + 10} r={4.6} /></>)}
      {f === "ork" && <polygon points={`${x - 5},${y0 + 6} ${x + 5},${y0 + 6} ${x + 6},${y0 + 11} ${x - 6},${y0 + 11}`} />}
      {f === "adm" && <polygon points={`${x - 6},${y0 + 5} ${x},${y0 - 6} ${x + 6},${y0 + 5}`} />}
      {f === "nec" && (<><circle cx={x - 1.8} cy={y0 + 3.6} r={1.1} fill="var(--c)" /><circle cx={x + 1.8} cy={y0 + 3.6} r={1.1} fill="var(--c)" /></>)}
      {gun === "rifle" && <rect x={x + 3} y={y0 + 14} width={20} height={3} rx={1} />}
      {gun === "long" && <rect x={x + 2} y={y0 + 15} width={34} height={2.4} rx={1} />}
      {gun === "blade" && <polygon points={`${x + 6},${y0 + 14} ${x + 22},${y0 - 6} ${x + 25},${y0 - 3} ${x + 9},${y0 + 17}`} fill="var(--c)" />}
      {hand}
    </g>
  );
}

const Wheel = ({ cx }: { cx: number }) => (<><circle cx={cx} cy={G - 8} r={8} /><circle cx={cx} cy={G - 8} r={3.5} fill="var(--card)" /></>);

function Tank({ f }: { f: FactionId }) {
  return (
    <g>
      <rect x={34} y={G - 10} width={92} height={10} rx={5} />
      <polygon points="40,62 120,62 112,46 52,46" />
      <rect x={62} y={34} width={36} height={13} rx={2} />
      <rect x={96} y={37} width={42} height={4} rx={1} fill="var(--c)" />
      {f === "nec" && <rect x={44} y={52} width={72} height={2.5} fill="var(--c)" />}
      {f === "adm" && <circle cx={80} cy={40} r={4} fill="var(--c)" />}
      {f === "ork" && <rect x={30} y={50} width={14} height={4} fill="var(--c)" />}
    </g>
  );
}

function Titan({ f }: { f: FactionId }) {
  return (
    <g>
      <polygon points="58,72 66,38 74,38 76,72 70,72 68,52 64,72" />
      <polygon points="86,72 84,38 94,38 102,72 96,72 92,52 90,72" />
      <polygon points="50,36 110,36 104,14 56,14" />
      <rect x={104} y={18} width={34} height={7} rx={1} fill="var(--c)" />
      <rect x={20} y={20} width={34} height={7} rx={1} />
      <circle cx={80} cy={25} r={f === "nec" ? 6 : 5} fill="var(--c)" />
    </g>
  );
}

function Silhouette({ e }: { e: Entry }) {
  const f = e.faction;
  const n = hash(e.id);
  if (e.kind === "commander") {
    return (
      <g>
        <polygon points="62,30 98,30 108,72 52,72" opacity={0.55} />
        <Soldier x={80} h={52} f={f} gun="blade" />
        <rect x={50} y={8} width={2.4} height={64} />
        <polygon points="52,8 74,12 52,22" fill="var(--c)" />
      </g>
    );
  }
  if (e.kind === "building") {
    switch (e.bk) {
      case "hq":
        return (<g><rect x={46} y={46} width={68} height={26} /><rect x={62} y={22} width={36} height={26} /><polygon points="70,22 90,22 80,2" /><rect x={74} y={54} width={12} height={18} fill="var(--card)" /><rect x={79} y={8} width={2} height={14} fill="var(--c)" /></g>);
      case "production":
        return (<g><rect x={30} y={38} width={100} height={34} /><polygon points="30,38 80,22 130,38" /><path d="M64 72V54a16 16 0 0 1 32 0v18z" fill="var(--card)" /><rect x={36} y={44} width={14} height={4} fill="var(--c)" /><rect x={110} y={44} width={14} height={4} fill="var(--c)" /></g>);
      case "economy":
        return (<g><rect x={48} y={30} width={34} height={42} rx={6} /><rect x={92} y={44} width={26} height={28} rx={4} /><rect x={82} y={38} width={10} height={4} /><rect x={53} y={36} width={24} height={4} fill="var(--c)" /><rect x={53} y={46} width={24} height={4} fill="var(--c)" /><rect x={53} y={56} width={24} height={4} fill="var(--c)" /></g>);
      case "defense":
        return (<g><polygon points="50,72 58,50 102,50 110,72" /><rect x={64} y={36} width={32} height={15} rx={2} /><rect x={94} y={40} width={36} height={4} fill="var(--c)" /><rect x={76} y={26} width={8} height={10} /></g>);
      default:
        return (<g><path d="M56 72a24 24 0 0 1 48 0z" /><rect x={79} y={14} width={2.4} height={22} /><circle cx={80} cy={12} r={4} fill="var(--c)" /><circle cx={80} cy={48} r={16 + (n % 3)} fill="none" stroke="var(--c)" strokeWidth={2} /></g>);
    }
  }
  switch (e.role) {
    case "line": {
      const k = 3 + (n % 2);
      return (<g>{Array.from({ length: k }, (_, i) => <Soldier key={i} x={80 + (i - (k - 1) / 2) * 26} h={34 + ((i + n) % 3) * 2} f={f} />)}</g>);
    }
    case "melee": {
      const k = 2 + (n % 2);
      return (<g>{Array.from({ length: k }, (_, i) => <Soldier key={i} x={72 + (i - (k - 1) / 2) * 30} f={f} gun="blade" />)}</g>);
    }
    case "ranged":
      return (<g><Soldier x={58} h={34} f={f} gun="long" /><Soldier x={100} h={38} f={f} gun="long" /><rect x={40} y={G - 1} width={80} height={2} fill="var(--c)" /></g>);
    case "harass":
      return (<g><Wheel cx={52} /><Wheel cx={112} /><polygon points="50,60 112,60 124,44 100,40 76,52 60,46" /><circle cx={92} cy={34} r={4.2} /><polygon points="86,38 98,38 100,52 84,52" /><rect x={118} y={44} width={22} height={3} fill="var(--c)" /></g>);
    case "armor":
      return <Tank f={f} />;
    case "support":
      return (<g><Soldier x={66} f={f} gun="none" /><rect x={84} y={46} width={30} height={26} rx={3} /><circle cx={99} cy={59} r={7} fill="var(--c)" /><circle cx={99} cy={59} r={2.6} fill="var(--card)" /></g>);
    default:
      return <Titan f={f} />;
  }
}

/**
 * The plate. `card` is the small banner of a list card, `hero` the large one at the top of an entry page.
 * Decorative: the name next to it already says what it is.
 */
export function EntryArt({ entry, size = "card", className }: { entry: Entry; size?: "card" | "hero"; className?: string }) {
  const n = hash(entry.id);
  return (
    <div
      aria-hidden
      className={cn(
        "relative isolate overflow-hidden border border-border text-[color-mix(in_oklab,var(--c)_28%,#efe3c8)] [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]",
        size === "hero" ? "h-56 sm:h-72" : "h-36",
        className,
      )}
      style={{ background: "radial-gradient(120% 90% at 50% 105%, color-mix(in oklab, var(--c) 38%, transparent), transparent 62%), linear-gradient(180deg, var(--muted), var(--card))" }}
    >
      <div className="absolute inset-0 -z-10 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(var(--foreground) 1px, transparent 1px), linear-gradient(90deg, var(--foreground) 1px, transparent 1px)", backgroundSize: "16px 16px" }} />
      <Emblem faction={entry.faction} className="absolute top-1/2 left-1/2 -z-10 size-[135%] -translate-x-1/2 -translate-y-1/2 text-(--c) opacity-[0.09]" />
      <svg viewBox="22 2 116 88" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 size-full fill-current drop-shadow-[0_0_7px_var(--g)] drop-shadow-[0_6px_10px_rgba(0,0,0,0.5)]">
        <Silhouette e={entry} />
        <rect x={0} y={G} width={200} height={18} fill="var(--card)" opacity={0.85} />
        <rect x={0} y={G} width={200} height={1.6} fill="var(--c)" />
        {Array.from({ length: 3 + (n % 4) }, (_, i) => <rect key={i} x={30 + i * 7} y={G + 6} width={4} height={4} fill="var(--c)" opacity={0.8} />)}
      </svg>
      <span className="absolute top-1.5 right-2 h-1.5 w-1.5 bg-(--c)" />
      <span className="absolute top-1.5 left-4 h-1 w-8 bg-(--c) opacity-70" />
    </div>
  );
}
