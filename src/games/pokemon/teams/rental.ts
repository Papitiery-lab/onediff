import { importTeam } from "../showdown";
import type { RefTeam } from "./refs";

/**
 * Rental teams published by 1DIFF: a team built in the game, shared with its rental code (the "Team ID" of the
 * game's Share Battle Team screen) so anyone can copy it in one tap. Unlike a reference team read from a
 * tournament, the sets here are exact, stat points included. To add one: paste its Showdown export, its code and
 * the day it was published; the code is checked against the game by its owner.
 */
const RENTALS: { code: string; title: string; date: string; paste: string }[] = [
  {
    code: "YHLL079V9X",
    title: "Pluie · Pelipper, Archaludon, Staraptor",
    date: "2026-12-20",
    paste: `Pelipper @ Sitrus Berry
Ability: Drizzle
EVs: 2 HP / 32 SpA / 32 Spe
Bold Nature
- Weather Ball
- Hurricane
- Tailwind
- Protect

Staraptor @ Staraptite
Ability: Intimidate
EVs: 32 HP / 2 Atk / 32 Spe
Jolly Nature
- Brave Bird
- Close Combat
- Tailwind
- Protect

Swampert @ Swampertite
Ability: Torrent
EVs: 32 HP / 32 Def / 2 SpD
Adamant Nature
- Wave Crash
- Earthquake
- Ice Punch
- Protect

Archaludon @ Assault Vest
Ability: Stamina
EVs: 2 HP / 32 SpA / 32 Spe
Bold Nature
- Flash Cannon
- Electro Shot
- Draco Meteor
- Snarl

Gholdengo @ Life Orb
Ability: Good as Gold
EVs: 2 HP / 32 SpA / 32 Spe
Timid Nature
- Make It Rain
- Shadow Ball
- Power Gem
- Protect

Sinistcha @ Rocky Helmet
Ability: Hospitality
EVs: 32 HP / 14 Def / 19 SpD / 1 Spe
Bold Nature
- Matcha Gotcha
- Rage Powder
- Trick Room
- Protect`,
  },
];

/** The rental teams of 1DIFF as reference teams (id "1d-<code>"), with their exact sets. */
export function rentalTeams(): RefTeam[] {
  return RENTALS.flatMap((r) => {
    const sets = importTeam(r.paste);
    if (sets.length !== 6) return [];
    return [{
      id: `1d-${r.code}`,
      player: "1DIFF",
      event: r.title,
      eventUrl: null,
      result: "",
      date: r.date,
      mons: sets.map((s) => s.species),
      sets,
      code: r.code,
      paste: null,
      source: "1diff" as const,
      exact: true,
    }];
  });
}
