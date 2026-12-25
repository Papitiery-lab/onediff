import { handlers } from "@/games/pokemon/account-store";

/** The Pokémon Champions teams of the signed-in player (60 at most, six sets each). 401 when signed out. */
const h = handlers("pkm_teams", "teams", 60, (e) => Array.isArray(e.sets) && e.sets.length <= 6);
export const GET = h.GET;
export const PUT = h.PUT;
