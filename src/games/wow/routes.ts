/**
 * Public keys of Keystone.guru routes shown with its official embed, by normalised dungeon name (see routeKey).
 * Keystone.guru's agreement: embed only, no copy of routes, no MDT import. Filled with the routes it recommends.
 */
export const ROUTES: Record<string, string[]> = {};

/** "The Dawnbreaker" and "L'Aube-Brisée" must not collide: the key is the English name, lower case, letters and digits only. */
export const routeKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "");

export const routesFor = (name: string): string[] => (ROUTES[routeKey(name)] ?? []).filter((k) => /^[A-Za-z0-9]{4,16}$/.test(k));
