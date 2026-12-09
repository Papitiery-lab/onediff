import { tl } from "@/i18n/analysis-lang";
import type { GameSummary, SummaryPlayer } from "@/games/aoe4/aoe4world/types";
import { itemKey } from "./game";
import type { Fight, Reading } from "./matchup";

/**
 * Defensive buildings (palisades, stone walls, towers, keeps), when they went up, and
 * whether they changed what the raids cost.
 */

export const DEFENSES = ["palisade", "stone", "tower", "keep"] as const;
export type DefenseKind = (typeof DEFENSES)[number];

const KIND: [DefenseKind, RegExp][] = [
  ["palisade", /^palisade(_wall|_gate|_bastion)?$/],
  ["stone", /^stone_(wall|gate)(_tower)?$|^fortified_palisade/],
  ["tower", /^outpost$|^fortified_outpost$|^tower_house|^stone_tower$|^wooden_tower$|^tower$|^watch_tower/],
  ["keep", /^keep$|^wooden_fortress|^great_wall_fortress|^fortress$|^donjon/],
];

export const defenseKind = (key: string): DefenseKind | null => KIND.find(([, re]) => re.test(key))?.[0] ?? null;

export type PlayerDefenses = {
  profileId: number;
  name: string;
  team: number;
  /** Times each piece went up, by kind (wall segments count one by one). */
  built: Record<DefenseKind, number[]>;
};

export function playerDefenses(p: SummaryPlayer): PlayerDefenses {
  const built = Object.fromEntries(DEFENSES.map((k) => [k, [] as number[]])) as Record<DefenseKind, number[]>;
  for (const b of p.buildOrder) {
    if (b.type !== "Building") continue;
    const kind = defenseKind(itemKey(b.icon));
    if (!kind) continue;
    built[kind].push(...(b.constructed.length ? b.constructed : b.finished).filter((t) => t > 0));
  }
  for (const k of DEFENSES) built[k].sort((a, c) => a - c);
  return { profileId: Number(p.profileId), name: p.name, team: Number(p.team), built };
}

export const defenses = (summary: GameSummary) => summary.players.map(playerDefenses);

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
/** Towers and keeps count most against raids; walls count by segments. */
const guards = (d: PlayerDefenses[], before: number) => d.reduce((n, x) => n + x.built.tower.filter((t) => t < before).length + x.built.keep.filter((t) => t < before).length, 0);
const walls = (d: PlayerDefenses[], before: number) => d.reduce((n, x) => n + x.built.palisade.filter((t) => t < before).length + x.built.stone.filter((t) => t < before).length, 0);

/** Readings on the viewer's side: defending against raids, and the opponents' walls. */
export function defenseReadings(summary: GameSummary, profileId: number, fights: Fight[], villagerDeaths: number[] = []): Reading[] {
  const me = summary.players.find((p) => Number(p.profileId) === profileId);
  if (!me) return [];
  const all = defenses(summary);
  const mine = all.filter((d) => d.team === Number(me.team));
  const theirs = all.filter((d) => d.team !== Number(me.team));
  const team = mine.length > 1;
  const out: Reading[] = [];
  const raids = fights.filter((f) => f.kind === "raided" && f.from < 25 * 60);

  if (raids.length) {
    const t0 = raids[0].from;
    const lostIn = (from: number, to: number) => villagerDeaths.filter((t) => t >= from && t < to).length;
    const before = guards(mine, t0) + walls(mine, t0);
    // First tower or keep, or fifth wall segment, built in the five minutes after the first raid.
    const pieces = mine
      .flatMap((d) => [...d.built.tower, ...d.built.keep])
      .filter((t) => t >= t0 && t <= t0 + 300)
      .sort((x, y) => x - y);
    const wallPieces = mine
      .flatMap((d) => [...d.built.palisade, ...d.built.stone])
      .filter((t) => t >= t0 && t <= t0 + 300)
      .sort((x, y) => x - y);
    const tDef = Math.min(pieces[0] ?? Infinity, wallPieces[4] ?? Infinity);
    if (before === 0 && tDef === Infinity) {
      out.push({
        tone: raids.length > 1 ? "bad" : "risky",
        title: tl("Aucune défense face aux raids", "No defense against raids"),
        detail: tl(`Premier raid subi à ${clock(t0)} (${plural(raids[0].mine.villagers, tl("villageois perdu", "villager lost"), tl("villageois perdus", "villagers lost"))}), et ${team ? tl("ton équipe n'a", "your team hasn't") : tl("tu n'as", "you haven't")} construit ni tour, ni donjon, ni mur dans les cinq minutes qui suivent. Un poste avancé ou une tour près de l'or et du bois, et quelques palissades sur l'accès, arrêtent la plupart des raids de cavalerie.`, `First raid suffered at ${clock(t0)} (${plural(raids[0].mine.villagers, tl("villageois perdu", "villager lost"), tl("villageois perdus", "villagers lost"))}), and ${team ? tl("ton équipe n'a", "your team hasn't") : tl("tu n'as", "you haven't")} built no tower, keep or wall in the five minutes after. An outpost or a tower near gold and wood, and a few palisades on the approach, stop most cavalry raids.`),
      });
    } else if (tDef !== Infinity) {
      // Villager losses per minute between the first raid and the defenses, then for as long after them.
      const span = Math.max(180, Math.min(300, tDef - t0));
      const rateBefore = (lostIn(t0, tDef) * 60) / Math.max(60, tDef - t0);
      const rateAfter = (lostIn(tDef, tDef + span) * 60) / span;
      const fmt = (n: number) => (Math.round(n * 10) / 10).toLocaleString(tl("fr-FR", "en-US"));
      if (rateBefore > 0 && rateAfter <= 0.6 * rateBefore)
        out.push({
          key: "defenses-paid",
          tone: "good",
          title: tl("Les défenses ont payé", "Defenses paid off"),
          detail: tl(`Après le raid de ${clock(t0)}, ${team ? tl("ton équipe a", "your team") : tl("tu as", "you")} construit des défenses dès ${clock(tDef)}. Les pertes de villageois sont passées de ${fmt(rateBefore)} à ${fmt(rateAfter)} par minute dans les ${Math.round(span / 60)} minutes qui ont suivi.`, `After the ${clock(t0)} raid, ${team ? tl("ton équipe a", "your team") : tl("tu as", "you")} built defenses by ${clock(tDef)}. Villager losses dropped from ${fmt(rateBefore)} to ${fmt(rateAfter)} per minute over the next ${Math.round(span / 60)} minutes.`),
        });
      else if (rateBefore > 0)
        out.push({
          tone: "risky",
          title: tl("Des défenses, mais les raids passent encore", "Defenses, but raids still get through"),
          detail: tl(`Défenses construites dès ${clock(tDef)} après le raid de ${clock(t0)}, mais les pertes de villageois n'ont pas baissé (${fmt(rateBefore)} par minute avant, ${fmt(rateAfter)} après). Place les tours là où l'adversaire entre (or, bois éloigné) et garde des unités près des ressources exposées.`, `Defenses built by ${clock(tDef)} after the ${clock(t0)} raid, but villager losses didn't drop (${fmt(rateBefore)} per minute before, ${fmt(rateAfter)} after). Place towers where the opponent comes in (gold, far wood) and keep units near exposed resources.`),
        });
    }
  }

  const enemyWalls = walls(theirs, Infinity);
  const enemyGuards = guards(theirs, Infinity);
  if (enemyWalls >= 20) {
    const firstWall = Math.min(...theirs.flatMap((d) => [...d.built.palisade, ...d.built.stone]));
    out.push({
      tone: "info",
      title: tl("Ils se sont murés", "They walled in"),
      detail: tl(`En face : ${plural(enemyWalls, tl("segment de mur", "wall segment"), tl("segments de murs", "wall segments"))}, le premier à ${clock(firstWall)}${enemyGuards ? `, et ${plural(enemyGuards, tl("tour ou donjon", "tower or keep"), tl("tours et donjons", "towers and keeps"))}` : ""}. Contre des murs, attaquer les ressources hors des murs ou venir avec des engins de siège ; sinon, en profiter pour prendre l'économie.`, `Opposing side: ${plural(enemyWalls, tl("segment de mur", "wall segment"), tl("segments de murs", "wall segments"))}, the first at ${clock(firstWall)}${enemyGuards ? `, et ${plural(enemyGuards, tl("tour ou donjon", "tower or keep"), tl("tours et donjons", "towers and keeps"))}` : ""}. Against walls, attack resources outside the walls or bring siege; otherwise take advantage to grab the economy.`),
    });
  }

  const myWalls = walls(mine, Infinity);
  const myGuards = guards(mine, Infinity);
  if (!fights.some((f) => f.kind === "raided") && myWalls + myGuards >= 25 && summary.duration < 25 * 60) {
    out.push({
      tone: "info",
      title: tl("Beaucoup de défenses pour peu de raids", "Lots of defenses for few raids"),
      detail: tl(`${plural(myWalls, tl("segment de mur", "wall segment"), tl("segments de murs", "wall segments"))} et ${plural(myGuards, tl("tour ou donjon", "tower or keep"), tl("tours et donjons", "towers and keeps"))} de ton côté, sans raid subi. Les défenses coûtent des ressources et du temps de villageois : à doser selon la menace réelle.`, `${plural(myWalls, tl("segment de mur", "wall segment"), tl("segments de murs", "wall segments"))} and ${plural(myGuards, tl("tour ou donjon", "tower or keep"), tl("tours et donjons", "towers and keeps"))} on your side, with no raid suffered. Defenses cost resources and villager time: size them to the real threat.`),
    });
  }
  return out;
}
