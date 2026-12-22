/** The shortcuts under the home search: pure choice logic, so it is tested without a page. */
export type DoorGame =
  | "aoe4"
  | "sc2"
  | "pokemon-champions"
  | "dow4"
  | "lol"
  | "tft"
  | "wow";
export type Door = {
  game: DoorGame;
  kind: "analyse" | "lastGame" | "meta" | "competition";
  href: string;
};

/** Where each game's meta and competition live (a game without one has no entry). */
export const DOOR_PAGES: Record<
  DoorGame,
  { meta?: string; competition?: string; home: string }
> = {
  aoe4: {
    meta: "/aoe4/civilisations",
    competition: "/aoe4/esport",
    home: "/aoe4",
  },
  sc2: { meta: "/sc2/meta", competition: "/sc2/esport", home: "/sc2" },
  "pokemon-champions": {
    meta: "/pokemon-champions/meta",
    competition: "/pokemon-champions/esport",
    home: "/pokemon-champions",
  },
  dow4: { meta: "/dow4/tier-lists", home: "/dow4" },
  lol: { meta: "/lol/tier-list", competition: "/lol/esport", home: "/lol" },
  tft: { meta: "/tft/meta", competition: "/tft/esport", home: "/tft" },
  wow: { meta: "/wow/mythique-plus", competition: "/wow/esport", home: "/wow" },
};

/** Open to everyone: LoL stays for linked accounts only; SC2, TFT and DoW IV are paused (see PAUSED_GAMES). */
const VISITOR_GAMES: DoorGame[] = ["aoe4", "pokemon-champions", "wow"];

/**
 * Signed in: the first linked game opens with its analysis (the last game page when known),
 * then the meta and the competition of the second linked game, else of the same game.
 */
export function playerDoors(
  linked: DoorGame[],
  lastGame?: string | null,
): Door[] {
  const [main, second] = linked;
  if (!main) return [];
  const other = second ?? main;
  const doors: Door[] = [
    {
      game: main,
      kind: lastGame ? "lastGame" : "analyse",
      href: lastGame ?? DOOR_PAGES[main].home,
    },
  ];
  const meta = DOOR_PAGES[other].meta ?? DOOR_PAGES[main].meta;
  const comp = DOOR_PAGES[other].competition ?? DOOR_PAGES[main].competition;
  if (meta)
    doors.push({
      game: DOOR_PAGES[other].meta ? other : main,
      kind: "meta",
      href: meta,
    });
  if (comp)
    doors.push({
      game: DOOR_PAGES[other].competition ? other : main,
      kind: "competition",
      href: comp,
    });
  return doors;
}

/** Visitors: three open games, a meta or a competition each, rotating a little every day. */
export function visitorDoors(day: number): Door[] {
  const n = VISITOR_GAMES.length;
  const doors: Door[] = [];
  for (let i = 0; i < 3; i++) {
    const game = VISITOR_GAMES[(day + i) % n];
    const p = DOOR_PAGES[game];
    const kind = p.competition && (day + i) % 2 === 1 ? "competition" : "meta";
    doors.push({
      game,
      kind,
      href: (kind === "competition" ? p.competition : p.meta) ?? p.home,
    });
  }
  return doors;
}
