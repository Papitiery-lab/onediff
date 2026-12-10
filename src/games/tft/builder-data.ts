import type { TftData } from "./data/ddragon";
import type { ItemBonus } from "./sim";
import type { BuilderChampion, BuilderTrait } from "./team";

export type BuilderItem = { id: string; name: string; icon: string; bonus: ItemBonus; /** A complete item or a component (a part: worn alone, it gives its own stats). */ kind: "complete" | "component" };

/** What the team builder and the simulator need from the set: small enough to hand to a client component. */
export function builderData(data: TftData): { champions: BuilderChampion[]; traits: BuilderTrait[]; items: BuilderItem[] } {
  const champions = data.champions.map((c) => {
    const d = data.details[c.name];
    return { id: c.id, name: c.name, cost: c.cost, icon: c.icon, traits: d?.traits ?? [], stats: d?.stats ?? null, ability: d?.ability?.name ?? null, abilityEn: d?.ability?.descEn ?? null };
  });
  const traits = data.traits.map((x) => ({ id: x.id, name: x.name, icon: x.icon, tiers: data.traitInfo[x.name]?.tiers ?? [], kind: data.traitInfo[x.name]?.kind ?? "", key: data.traitInfo[x.name]?.key, descEn: data.traitInfo[x.name]?.descEn, levelsEn: data.traitInfo[x.name]?.levelsEn }));
  // Complete items and components (a unit can wear a part alone), one per name.
  const seen = new Set<string>();
  const items = data.items
    .filter((i) => (i.kind === "complete" || i.kind === "component") && (i.kind === "component" || Object.keys(i.bonus).length > 0) && !seen.has(i.name) && seen.add(i.name))
    .map((i) => ({ id: i.id, name: i.name, icon: i.icon, bonus: i.bonus, kind: i.kind as "complete" | "component" }));
  return { champions: champions.filter((c) => c.traits.length > 0), traits, items };
}
