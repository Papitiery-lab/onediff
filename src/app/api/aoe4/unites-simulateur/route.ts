import { getToolUnits } from "@/games/aoe4/tools/units";

/**
 * The combat units of one civilization, for the army simulator: the page sends only the civs of the two starting armies
 * and fetches another civ here when the player picks it (the whole catalogue weighed about 1 MB, audit 23/12).
 */
export async function GET(req: Request) {
  const civ = new URL(req.url).searchParams.get("civ") ?? "";
  if (!/^[a-z_]{2,30}$/.test(civ)) return Response.json({ error: "civ" }, { status: 400 });
  const units = (await getToolUnits()).filter((u) => u.combat && u.civs.includes(civ));
  return Response.json(units, { headers: { "Cache-Control": "public, max-age=3600" } });
}
