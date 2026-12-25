import { handlers } from "@/games/pokemon/account-store";

/** The battle log of the signed-in player (200 at most). 401 when signed out. */
const h = handlers("pkm_battles", "battles", 200, (e) => typeof e.win === "boolean");
export const GET = h.GET;
export const PUT = h.PUT;
