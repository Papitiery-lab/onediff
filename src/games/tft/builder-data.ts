import type { TftData } from "./data/ddragon";
import type { BuilderChampion, BuilderTrait } from "./team";

/** What the team builder and the simulator need from the set: small enough to hand to a client component. */
export function builderData(data: TftData): { champions: BuilderChampion[]; traits: BuilderTrait[] } {
  const champions = data.champions.map((c) => {
    const d = data.details[c.name];
    return { id: c.id, name: c.name, cost: c.cost, icon: c.icon, traits: d?.traits ?? [], stats: d?.stats ?? null, ability: d?.ability?.name ?? null };
  });
  const traits = data.traits.map((x) => ({ id: x.id, name: x.name, icon: x.icon, tiers: data.traitInfo[x.name]?.tiers ?? [], kind: data.traitInfo[x.name]?.kind ?? "" }));
  return { champions: champions.filter((c) => c.traits.length > 0), traits };
}
