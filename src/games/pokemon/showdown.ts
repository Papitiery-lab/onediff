import { ITEMS, MOVES, NATURES, SPECIES, STATS, speciesByName, toId, type Stat } from "./dex";

/** One team member as Pokémon Showdown writes it. Stat points: 0–32 per stat, 66 in all. */
export type SetData = {
  species: string;
  item: string;
  ability: string;
  nature: string;
  moves: string[];
  points: Record<Stat, number>;
};
export const MAX_POINTS = 66;
export const MAX_PER_STAT = 32;
export const emptyPoints = (): Record<Stat, number> => ({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
export const spentPoints = (p: Record<Stat, number>) => STATS.reduce((a, s) => a + p[s], 0);

const LABEL: Record<Stat, string> = { hp: "HP", atk: "Atk", def: "Def", spa: "SpA", spd: "SpD", spe: "Spe" };

/** Showdown text of one set (the "EVs" line carries the stat points, which Champions' format reads as such). */
export function exportSet(s: SetData): string {
  const sp = SPECIES.find((x) => x.id === s.species);
  if (!sp) return "";
  const lines = [`${sp.name}${s.item ? ` @ ${ITEMS[s.item]?.name ?? s.item}` : ""}`];
  if (s.ability) lines.push(`Ability: ${s.ability}`);
  lines.push("Level: 50");
  const evs = STATS.filter((k) => s.points[k] > 0).map((k) => `${s.points[k]} ${LABEL[k]}`);
  if (evs.length) lines.push(`EVs: ${evs.join(" / ")}`);
  if (s.nature) lines.push(`${s.nature} Nature`);
  for (const m of s.moves) if (m) lines.push(`- ${MOVES[m]?.name ?? m}`);
  return lines.join("\n");
}
export const exportTeam = (team: SetData[]) => team.map(exportSet).filter(Boolean).join("\n\n");

const STAT_BY_LABEL = Object.fromEntries(Object.entries(LABEL).map(([k, v]) => [v.toLowerCase(), k as Stat]));
const ITEM_BY_NAME = new Map(Object.entries(ITEMS).map(([id, i]) => [toId(i.name), id]));
const MOVE_BY_NAME = new Map(Object.entries(MOVES).map(([id, m]) => [toId(m.name), id]));

/** Reads a team pasted from Showdown (or a Limitless / pokepast.es export). Unknown names are dropped. */
export function importTeam(text: string): SetData[] {
  const out: SetData[] = [];
  for (const block of text.split(/\n\s*\n/)) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const [head, itemName] = lines[0].split(" @ ").map((s) => s.trim());
    // "Nickname (Species)" or "Species (M)": the species is the last name in brackets that matches one.
    const bracket = /\(([^()]+)\)\s*(\([MF]\))?$/.exec(head)?.[1];
    const sp = (bracket && speciesByName(bracket)) || speciesByName(head.replace(/\s*\([MF]\)$/, ""));
    if (!sp) continue;
    const set: SetData = { species: sp.id, item: ITEM_BY_NAME.get(toId(itemName ?? "")) ?? "", ability: "", nature: "", moves: [], points: emptyPoints() };
    for (const l of lines.slice(1)) {
      if (l.startsWith("Ability:")) {
        const a = l.slice(8).trim();
        set.ability = sp.abilities.find((x) => toId(x) === toId(a)) ?? "";
      } else if (/^(EVs|SPs?):/i.test(l)) {
        for (const part of l.slice(l.indexOf(":") + 1).split("/")) {
          const m = /(\d+)\s*(\w+)/.exec(part);
          const stat = m && STAT_BY_LABEL[m[2].toLowerCase()];
          if (stat) set.points[stat] = Math.min(MAX_PER_STAT, Number(m[1]));
        }
      } else if (/ Nature$/.test(l)) {
        const n = l.replace(/ Nature$/, "").trim();
        if (n in NATURES) set.nature = n;
      } else if (l.startsWith("- ") && set.moves.length < 4) {
        const id = MOVE_BY_NAME.get(toId(l.slice(2)));
        if (id) set.moves.push(id);
      }
    }
    out.push(set);
    if (out.length === 6) break;
  }
  return out;
}

/** A Limitless team list (names as the game shows them) as Showdown text, without stat points: they are not published. */
export function exportLimitlessTeam(team: { name: string; item: string | null; ability: string | null; attacks: string[]; nature: string | null }[]): string {
  return team
    .map((m) => {
      const lines = [`${m.name}${m.item ? ` @ ${m.item}` : ""}`];
      if (m.ability) lines.push(`Ability: ${m.ability}`);
      lines.push("Level: 50");
      if (m.nature) lines.push(`${m.nature} Nature`);
      for (const a of m.attacks) lines.push(`- ${a}`);
      return lines.join("\n");
    })
    .join("\n\n");
}
