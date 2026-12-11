import type { BuildingKind, CostBracket, RoleId } from "../codex";

/**
 * Small icons for the encyclopedia filters (role, building type, cost), drawn by 1DIFF as simple outlines.
 * The colour comes from `currentColor`; each icon is decorative, the filter's label says what it is.
 */
const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-4 shrink-0" } as const;

export type FilterIconId = RoleId | BuildingKind | CostBracket | "all";

export function FilterIcon({ id }: { id: FilterIconId }) {
  switch (id) {
    case "all":
      return (<svg {...base}><rect x="4" y="4" width="6" height="6" /><rect x="14" y="4" width="6" height="6" /><rect x="4" y="14" width="6" height="6" /><rect x="14" y="14" width="6" height="6" /></svg>);
    // Roles
    case "line":
      return (<svg {...base}><circle cx="8" cy="6" r="2.2" /><path d="M8 9v6l-2 5M8 15l2 5M5 11l3-2 3 2" /><path d="M11 12h9" /></svg>);
    case "melee":
      return (<svg {...base}><path d="M5 19L19 5M14 5h5v5" /><path d="M19 19L5 5M10 5H5v5" opacity={0.55} /></svg>);
    case "ranged":
      return (<svg {...base}><circle cx="12" cy="12" r="6" /><path d="M12 3v4M12 17v4M3 12h4M17 12h4" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>);
    case "harass":
      return (<svg {...base}><path d="M13 3L5 14h6l-1 7 8-11h-6z" /></svg>);
    case "armor":
      return (<svg {...base}><rect x="3" y="14" width="16" height="5" rx="2.5" /><path d="M6 14l1.5-4h7L16 14" /><path d="M14 11.5h7" /></svg>);
    case "support":
      return (<svg {...base}><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></svg>);
    case "ultimate":
      return (<svg {...base}><path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.4 6.8 19.2l1-5.9L3.5 9.2l5.9-.8z" /></svg>);
    // Building types
    case "hq":
      return (<svg {...base}><path d="M5 21V12h14v9M9 12V7h6v5M12 7V2" /><path d="M10.5 21v-4h3v4" /></svg>);
    case "production":
      return (<svg {...base}><path d="M3 21V10l6 3V10l6 3V6h6v15z" /><path d="M8 21v-3h3v3" /></svg>);
    case "economy":
      return (<svg {...base}><ellipse cx="12" cy="7" rx="7" ry="3" /><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" /></svg>);
    case "defense":
      return (<svg {...base}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></svg>);
    case "tech":
      return (<svg {...base}><circle cx="12" cy="12" r="2" /><ellipse cx="12" cy="12" rx="9" ry="3.6" /><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" /></svg>);
    // Cost brackets
    case "low":
      return (<svg {...base}><circle cx="12" cy="12" r="7" /><path d="M12 9v6" /></svg>);
    case "mid":
      return (<svg {...base}><circle cx="9" cy="12" r="6" /><circle cx="16" cy="12" r="5" opacity={0.7} /></svg>);
    case "high":
      return (<svg {...base}><circle cx="8" cy="13" r="5" /><circle cx="14" cy="10" r="5" opacity={0.75} /><circle cx="17" cy="15" r="4" opacity={0.5} /></svg>);
    default:
      return (<svg {...base}><circle cx="12" cy="12" r="8" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01" /></svg>);
  }
}
