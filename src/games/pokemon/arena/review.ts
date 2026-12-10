import { coachBattle, type CoachSet, type CoachTip } from "./coach";

/**
 * What went well and what to work on in a team battle, read from the whole battle log (the player is p1).
 * Only counts are kept: the sentences are written on the "Mes résultats" page, in the visitor's language.
 */
export type Review = {
  turns: number;
  brought: number;
  /** Opposing Pokémon knocked out, and own Pokémon lost. */
  ko: number;
  lost: number;
  /** Turn of the first K.O. on each side (0 = none). */
  firstKo: number;
  firstLost: number;
  /** The player's hits: super effective, resisted, into an immunity, missed or failed. */
  se: number;
  resisted: number;
  immune: number;
  missed: number;
  /** Super effective hits taken. */
  seTaken: number;
  /** HP shares dealt and taken (sum of percentages). */
  dealt: number;
  taken: number;
  /** Attacks blocked by the player's Protect. */
  blocked: number;
  /** Speed control the player set (Tailwind, Trick Room) and statuses given and taken. */
  speed: number;
  statusDone: number;
  statusTaken: number;
  mega: boolean;
  /** The team held a Mega Stone but never Mega Evolved. */
  megaMissed: boolean;
  /** Concrete advice (attack into a resistance, switch to anticipate, the foe's plan), see coach.ts. */
  tips?: CoachTip[];
};

const side = (ident = "") => (ident.startsWith("p1") ? "p1" : ident.startsWith("p2") ? "p2" : "");
const key = (ident: string) => ident.replace(/^(p\d)[a-z]?:/, "$1:").trim();
const pct = (cond = "") => {
  if (!cond || cond.endsWith("fnt") || cond.startsWith("0")) return 0;
  const [a, b] = cond.split(" ")[0].split("/").map(Number);
  return b ? (100 * a) / b : 0;
};

export function reviewBattle(lines: string[], opts: { brought: number; hadMegaStone: boolean; mySets?: CoachSet[] }): Review {
  const r: Review = { turns: 0, brought: opts.brought, ko: 0, lost: 0, firstKo: 0, firstLost: 0, se: 0, resisted: 0, immune: 0, missed: 0, seTaken: 0, dealt: 0, taken: 0, blocked: 0, speed: 0, statusDone: 0, statusTaken: 0, mega: false, megaMissed: false };
  const hp = new Map<string, number>();
  let mover = "";
  for (const line of lines) {
    const [, cmd, ...a] = line.split("|");
    switch (cmd) {
      case "turn":
        r.turns = Number(a[0]) || r.turns;
        mover = "";
        break;
      case "switch":
      case "drag":
        hp.set(key(a[0]), pct(a[2]));
        break;
      case "move":
        mover = side(a[0]);
        if (mover === "p1" && /^(Tailwind|Trick Room)$/.test(a[1])) r.speed++;
        break;
      case "-damage": {
        const k = key(a[0]);
        const now = pct(a[1]);
        const lostHp = Math.max(0, (hp.get(k) ?? 100) - now);
        hp.set(k, now);
        if (side(a[0]) === "p2") r.dealt += lostHp;
        else r.taken += lostHp;
        break;
      }
      case "-heal":
        hp.set(key(a[0]), pct(a[1]));
        break;
      case "faint":
        if (side(a[0]) === "p2") {
          r.ko++;
          r.firstKo ||= Math.max(1, r.turns);
        } else {
          r.lost++;
          r.firstLost ||= Math.max(1, r.turns);
        }
        break;
      case "-supereffective":
        if (side(a[0]) === "p2") r.se++;
        else r.seTaken++;
        break;
      case "-resisted":
        if (side(a[0]) === "p2" && mover === "p1") r.resisted++;
        break;
      case "-immune":
        if (side(a[0]) === "p2" && mover === "p1") r.immune++;
        break;
      case "-miss":
        if (side(a[0]) === "p1") r.missed++;
        break;
      case "-activate":
        if (side(a[0]) === "p1" && /protect|detect|shield|bunker|silk trap|bulwark/i.test(a[1] ?? "") && mover === "p2") r.blocked++;
        break;
      case "-status":
        if (side(a[0]) === "p2") r.statusDone++;
        else r.statusTaken++;
        break;
      case "-mega":
        if (side(a[0]) === "p1") r.mega = true;
        break;
    }
  }
  r.dealt = Math.round(r.dealt);
  r.taken = Math.round(r.taken);
  r.megaMissed = opts.hadMegaStone && !r.mega;
  r.tips = coachBattle(lines, opts.mySets);
  return r;
}

export type ReviewPoint = { key: string; values?: Record<string, number> };

/** The review as a few sentences (message keys): what went well, then what to work on, most useful first. */
export function reviewPoints(r: Review): { good: ReviewPoint[]; work: ReviewPoint[] } {
  const good: ReviewPoint[] = [];
  const work: ReviewPoint[] = [];
  if (r.ko) good.push({ key: "kos", values: { n: r.ko, of: r.brought } });
  if (r.se >= 2) good.push({ key: "superEffective", values: { n: r.se } });
  if (r.dealt > r.taken + 50) good.push({ key: "damageEdge", values: { dealt: r.dealt, taken: r.taken } });
  if (r.speed) good.push({ key: "speedControl" });
  if (r.blocked) good.push({ key: "protects", values: { n: r.blocked } });
  if (r.statusDone) good.push({ key: "statuses", values: { n: r.statusDone } });
  if (r.mega) good.push({ key: "mega" });
  if (r.firstKo && (!r.firstLost || r.firstKo < r.firstLost)) good.push({ key: "firstBlood", values: { n: r.firstKo } });

  if (r.immune) work.push({ key: "immune", values: { n: r.immune } });
  if (r.seTaken >= 2) work.push({ key: "seTaken", values: { n: r.seTaken } });
  if (r.resisted >= 2) work.push({ key: "resisted", values: { n: r.resisted } });
  if (r.megaMissed) work.push({ key: "megaMissed" });
  if (r.firstLost && r.firstLost <= 2 && (!r.firstKo || r.firstLost < r.firstKo)) work.push({ key: "earlyLoss", values: { n: r.firstLost } });
  if (!r.speed && r.taken > r.dealt) work.push({ key: "noSpeed" });
  if (r.missed >= 2) work.push({ key: "missed", values: { n: r.missed } });
  if (!good.length) good.push({ key: "keepGoing" });
  if (!work.length) work.push({ key: "clean" });
  return { good: good.slice(0, 4), work: work.slice(0, 4) };
}
