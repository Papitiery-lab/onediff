import { handlers } from "@/games/pokemon/account-store";
import { cleanFight } from "@/games/dofus/fights";

/** The Kolizéum fights the signed-in player noted (500 at most). 401 when signed out. */
const h = handlers("dofus_fights", "fights", 500, (e) => cleanFight(e) !== null);
export const GET = h.GET;
export const PUT = h.PUT;
