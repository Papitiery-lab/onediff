import { handlers } from "@/games/pokemon/account-store";
import { SLOT_IDS } from "@/games/dofus/model";

/** The Dofus PvP builds of the signed-in player (60 at most). 401 when signed out: the browser then keeps them alone. */
const ok = new Set<string>(SLOT_IDS);
const h = handlers("dofus_builds", "builds", 60, (e) => !!e.slots && typeof e.slots === "object" && Object.keys(e.slots as object).every((k) => ok.has(k)) && typeof e.name === "string");
export const GET = h.GET;
export const PUT = h.PUT;
