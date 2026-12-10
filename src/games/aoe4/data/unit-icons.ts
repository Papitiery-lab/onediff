import { getIndex } from "./catalog";
import { pbgidIndex } from "./item-icons";
import { resolve } from "./names";

/** data.aoe4world unit id → icon URL (the index is cached for days). */
export async function unitIconMap(): Promise<Map<string, string>> {
  const [index, byPbgid] = await Promise.all([getIndex("unites").catch(() => []), pbgidIndex().catch(() => ({}))]);
  const map = new Map<string, string>(index.map((u) => [u.id, u.icon]));
  // The game id covers units the names dictionary has not learnt yet (new civilizations, age variants).
  for (const [id, item] of Object.entries(byPbgid)) map.set(`pbgid:${id}`, item.icon);
  return map;
}

/** Icon of a game's unit key ("horseman", "kirkman"…), or undefined when the data has none. */
export function unitIcon(icons: Map<string, string>, key: string, civ?: string, pbgid?: number): string | undefined {
  const e = resolve(key, { civ, type: "Unit" });
  return (e ? icons.get(e.id) : undefined) ?? (pbgid ? icons.get(`pbgid:${pbgid}`) : undefined);
}
