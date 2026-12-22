import { generalTips } from "./index";
import type { Tip } from "./tags";

/**
 * Paths by level (benchmark 22/12, Martin): the creators' general tips put in an order to learn them, one level at a time.
 * Each step holds tips chosen by hand in the 1DIFF base (ids of video-insights.json) and points to the 1DIFF page that
 * trains it. Titles and goals are in the messages (Aoe4Paths.<level>_<step>_title / _goal). When the base is regenerated,
 * the test lists any id that no longer exists.
 */
export const LEVELS = ["debutant", "intermediaire", "confirme"] as const;
export type Level = (typeof LEVELS)[number];

export type Step = { id: string; href: string; tips: string[] };

export const PATHS: Record<Level, Step[]> = {
  debutant: [
    { id: "villagers", href: "/aoe4/outils/production", tips: ["PTAk0i0kN2Y-c04", "6ymwddU6kkY-c03", "Kr2SNeOUvJk-c03", "BEMTyYYC3AA-c04", "y3cyWs7_zM8-c08"] },
    { id: "build", href: "/aoe4/builds", tips: ["m4hX_k92W8k-c02", "du7E832GDKs-c02", "hsD-2WONYAI-c01", "TSB9vXRsU0Y-c04", "m4hX_k92W8k-c03"] },
    { id: "protect", href: "/aoe4/encyclopedie/conseils#theme-defense", tips: ["pfAZibyLY0Q-c01", "N3jQhr6n8PI-c03", "d7prWnoAbkw-c03", "d7prWnoAbkw-c04", "327LV3iyKPI-c02", "PQjeFCIfMd0-c03"] },
    { id: "counters", href: "/aoe4/outils/simulateur", tips: ["TSB9vXRsU0Y-c11", "hDv5tRKnvlk-c01", "k_7_vhEfXg8-c02", "Y2FIR57lQoA-c05", "dpuZS88D_GM-c01", "Y2FIR57lQoA-c04"] },
    { id: "army", href: "/aoe4/outils/arbre", tips: ["d4ftDzPwGo0-c08", "f5yubGb6s3M-c07", "ziPxpCsT_Cw-c05", "jYGBP0lPzW0-c02", "2SA7No8aMlk-c05"] },
    { id: "scout", href: "/aoe4/outils/quiz", tips: ["k82hUtAntDM-c03", "6uuExnMLe3M-c03", "qbbOtB6zwrM-c04", "PTAk0i0kN2Y-c03", "ZadNCNlUbF4-c02"] },
  ],
  intermediaire: [
    { id: "pressure", href: "/aoe4/builds", tips: ["vjBwE8efcZw-c01", "vjBwE8efcZw-c09", "8YXuqhURuD4-c10", "uzbqYTjgWhQ-c05", "3ANExWRselc-c09"] },
    { id: "boom", href: "/aoe4/outils/production", tips: ["934hjHUUtQM-c01", "Y7TQapcHYIc-c02", "LFqh2H3J4ig-c03", "p4Lqj7mTVwA-c03", "xMuSumVV-0I-c05"] },
    { id: "map", href: "/aoe4/outils/cartes", tips: ["hJ7DyvWPLZE-c05", "8BDzHRFR7vI-c05", "b7J_hV49jR4-c02", "grLHbSlqajY-c08", "PgZ5RhK7Sz0-c10"] },
    { id: "fights", href: "/aoe4/outils/matchups", tips: ["mU9OolC2-HE-c07", "kHpKqylHv7Q-c06", "Ypy8Cx2GKb4-c08", "4VC848-uEO0-c06", "vjBwE8efcZw-c07", "9FXq1Dqd-O4-c06"] },
    { id: "defense", href: "/aoe4/encyclopedie/conseils#theme-defense", tips: ["St_OrlGw7-k-c05", "b5pilhhCuUQ-c10", "0RiFaaSk6FA-c07", "TO9nK0ACxpQ-c06", "f5yubGb6s3M-c03"] },
    { id: "read", href: "/aoe4/moi/parties", tips: ["Ig8GPXinopY-c04", "E2iWJY7zxYE-c02", "-gpRjrBmkmw-c01", "ZZq_-RXDMZU-c03", "ntXPAkKdkAM-c05"] },
  ],
  confirme: [
    { id: "timing", href: "/aoe4/timings", tips: ["dLfK5F2UQdU-c07", "hsD-2WONYAI-c08", "tj3bryZJ2rM-c06", "9vPtqOzHgTQ-c09", "hWBWrgl9s30-c10"] },
    { id: "control", href: "/aoe4/outils/cartes", tips: ["VorMYRId7Xk-c02", "VpewYGx4e1I-c03", "TGMo00yMAHQ-c15", "wRESaXfXmAw-c06", "pfAZibyLY0Q-c05"] },
    { id: "plans", href: "/aoe4/progression", tips: ["kIikmWZB_94-c01", "nRXxNoY3-BM-c04", "c0LENMkubUs-c07", "JshKyrYAVC0-c02", "eHo60ehI6qM-c05", "QtfiSkFhkjw-c08"] },
    { id: "siege", href: "/aoe4/outils/simulateur", tips: ["b5pilhhCuUQ-c12", "-85TbjkLhVY-c11", "ZZq_-RXDMZU-c06", "Szt-IY1u8S4-c07", "k82hUtAntDM-c04"] },
    { id: "imperial", href: "/aoe4/outils/compositions", tips: ["NNk9RYkU8dA-c08", "U2fqsDnDVrg-c08", "Ws77RC5pHR0-c08", "DFyWdDsYw_k-c07", "phLgjiaaqMY-c06"] },
    { id: "late", href: "/aoe4/outils/matchups", tips: ["U2fqsDnDVrg-c10", "I80slmyQCno-c08", "s8hBh07bBjI-c02", "4wLOt6EzvAA-c05", "Yy5juZ2jg7c-c08"] },
  ],
};

/** The tips of each step of a path, in the chosen order (an id missing from the base is skipped). */
export function pathTips(level: Level, tips: Tip[] = generalTips()): Record<string, Tip[]> {
  const byId = new Map(tips.map((t) => [t.id, t]));
  return Object.fromEntries(PATHS[level].map((s) => [s.id, s.tips.map((id) => byId.get(id)).filter((t): t is Tip => !!t)]));
}
