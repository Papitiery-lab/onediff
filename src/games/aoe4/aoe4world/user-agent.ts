/**
 * aoe4world asks every client to name itself and give a Discord contact in its User-Agent,
 * so they can reach us about load (Discord, Dec 2026). Never put "bot" or "spider" in it.
 * Every request to aoe4world.com and data.aoe4world.com sends these headers.
 */
export const AOE4WORLD_CONTACT = "Discord Papitiery";

export const AOE4WORLD_USER_AGENT =
  process.env.AOE4WORLD_USER_AGENT ?? `1DIFF/0.1 (+https://replay-lab-phi.vercel.app; contact: ${AOE4WORLD_CONTACT}; github.com/Papitiery-lab/replay-lab)`;

export const AOE4WORLD_HEADERS = { "User-Agent": AOE4WORLD_USER_AGENT, Accept: "application/json" } as const;
