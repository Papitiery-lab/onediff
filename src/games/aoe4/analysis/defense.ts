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
        title: "Aucune défense face aux raids",
        detail: `Premier raid subi à ${clock(t0)} (${plural(raids[0].mine.villagers, "villageois perdu", "villageois perdus")}), et ${team ? "ton équipe n'a" : "tu n'as"} construit ni tour, ni donjon, ni mur dans les cinq minutes qui suivent. Un poste avancé ou une tour près de l'or et du bois, et quelques palissades sur l'accès, arrêtent la plupart des raids de cavalerie.`,
      });
    } else if (tDef !== Infinity) {
      // Villager losses per minute between the first raid and the defenses, then for as long after them.
      const span = Math.max(180, Math.min(300, tDef - t0));
      const rateBefore = (lostIn(t0, tDef) * 60) / Math.max(60, tDef - t0);
      const rateAfter = (lostIn(tDef, tDef + span) * 60) / span;
      const fmt = (n: number) => (Math.round(n * 10) / 10).toLocaleString("fr-FR");
      if (rateBefore > 0 && rateAfter <= 0.6 * rateBefore)
        out.push({
          tone: "good",
          title: "Les défenses ont payé",
          detail: `Après le raid de ${clock(t0)}, ${team ? "ton équipe a" : "tu as"} construit des défenses dès ${clock(tDef)}. Les pertes de villageois sont passées de ${fmt(rateBefore)} à ${fmt(rateAfter)} par minute dans les ${Math.round(span / 60)} minutes qui ont suivi.`,
        });
      else if (rateBefore > 0)
        out.push({
          tone: "risky",
          title: "Des défenses, mais les raids passent encore",
          detail: `Défenses construites dès ${clock(tDef)} après le raid de ${clock(t0)}, mais les pertes de villageois n'ont pas baissé (${fmt(rateBefore)} par minute avant, ${fmt(rateAfter)} après). Place les tours là où l'adversaire entre (or, bois éloigné) et garde des unités près des ressources exposées.`,
        });
    }
  }

  const enemyWalls = walls(theirs, Infinity);
  const enemyGuards = guards(theirs, Infinity);
  if (enemyWalls >= 20) {
    const firstWall = Math.min(...theirs.flatMap((d) => [...d.built.palisade, ...d.built.stone]));
    out.push({
      tone: "info",
      title: "Ils se sont murés",
      detail: `En face : ${plural(enemyWalls, "segment de mur", "segments de murs")}, le premier à ${clock(firstWall)}${enemyGuards ? `, et ${plural(enemyGuards, "tour ou donjon", "tours et donjons")}` : ""}. Contre des murs, attaquer les ressources hors des murs ou venir avec des engins de siège ; sinon, en profiter pour prendre l'économie.`,
    });
  }

  const myWalls = walls(mine, Infinity);
  const myGuards = guards(mine, Infinity);
  if (!fights.some((f) => f.kind === "raided") && myWalls + myGuards >= 25 && summary.duration < 25 * 60) {
    out.push({
      tone: "info",
      title: "Beaucoup de défenses pour peu de raids",
      detail: `${plural(myWalls, "segment de mur", "segments de murs")} et ${plural(myGuards, "tour ou donjon", "tours et donjons")} de ton côté, sans raid subi. Les défenses coûtent des ressources et du temps de villageois : à doser selon la menace réelle.`,
    });
  }
  return out;
}
