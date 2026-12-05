import { getIndex } from "./catalog";
import { resolve } from "./names";

/** data.aoe4world unit id → icon URL (the index is cached for days). */
export async function unitIconMap(): Promise<Map<string, string>> {
  const index = await getIndex("unites").catch(() => []);
  return new Map(index.map((u) => [u.id, u.icon]));
}

/** Icon of a game's unit key ("horseman", "kirkman"…), or undefined when the data has none. */
export function unitIcon(icons: Map<string, string>, key: string, civ?: string): string | undefined {
  const e = resolve(key, { civ, type: "Unit" });
  return e ? icons.get(e.id) : undefined;
}
