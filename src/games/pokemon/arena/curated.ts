import type { SetData } from "../showdown";

/**
 * Two plans the live reference teams rarely show, written by hand so they can always be tried and faced:
 * Trick Room (slow, strong Pokémon that move first under it) and Perish Trap (Méga-Ectoplasma traps with Shadow Tag,
 * Perish Song counts down, Protect stalls the last turns).
 */
const pts = (o: Partial<SetData["points"]>): SetData["points"] => ({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...o });

export const CURATED_TEAMS: { id: string; sets: SetData[] }[] = [
  {
    id: "trickroom",
    sets: [
      { species: "hatterene", item: "focussash", ability: "Magic Bounce", nature: "Quiet", moves: ["trickroom", "dazzlinggleam", "psychic", "protect"], points: pts({ hp: 32, spa: 32, spd: 2 }) },
      { species: "farigiraf", item: "sitrusberry", ability: "Armor Tail", nature: "Relaxed", moves: ["trickroom", "psychicnoise", "hypervoice", "protect"], points: pts({ hp: 32, def: 32, spd: 2 }) },
      { species: "snorlax", item: "leftovers", ability: "Thick Fat", nature: "Brave", moves: ["bodyslam", "highhorsepower", "curse", "protect"], points: pts({ hp: 32, atk: 32, def: 2 }) },
      { species: "incineroar", item: "safetygoggles", ability: "Intimidate", nature: "Sassy", moves: ["fakeout", "flareblitz", "darkestlariat", "partingshot"], points: pts({ hp: 32, spd: 32, def: 2 }) },
      { species: "kingambit", item: "blackglasses", ability: "Defiant", nature: "Brave", moves: ["kowtowcleave", "suckerpunch", "ironhead", "protect"], points: pts({ hp: 32, atk: 32, spd: 2 }) },
      { species: "sinistcha", item: "mentalherb", ability: "Hospitality", nature: "Relaxed", moves: ["matchagotcha", "ragepowder", "trickroom", "lifedew"], points: pts({ hp: 32, def: 32, spd: 2 }) },
    ],
  },
  {
    id: "perishtrap",
    sets: [
      { species: "gengarmega", item: "", ability: "Shadow Tag", nature: "Timid", moves: ["perishsong", "protect", "shadowball", "sludgebomb"], points: pts({ hp: 2, spa: 32, spe: 32 }) },
      { species: "politoed", item: "sitrusberry", ability: "Water Absorb", nature: "Calm", moves: ["perishsong", "protect", "icywind", "muddywater"], points: pts({ hp: 32, spd: 32, def: 2 }) },
      { species: "whimsicott", item: "focussash", ability: "Prankster", nature: "Timid", moves: ["tailwind", "encore", "moonblast", "protect"], points: pts({ hp: 2, spa: 32, spe: 32 }) },
      { species: "incineroar", item: "safetygoggles", ability: "Intimidate", nature: "Careful", moves: ["fakeout", "flareblitz", "darkestlariat", "partingshot"], points: pts({ hp: 32, spd: 32, def: 2 }) },
      { species: "garchomp", item: "choicescarf", ability: "Rough Skin", nature: "Jolly", moves: ["earthquake", "dragonclaw", "rockslide", "stompingtantrum"], points: pts({ hp: 2, atk: 32, spe: 32 }) },
      { species: "kingambit", item: "blackglasses", ability: "Supreme Overlord", nature: "Adamant", moves: ["kowtowcleave", "suckerpunch", "ironhead", "protect"], points: pts({ hp: 32, atk: 32, spe: 2 }) },
    ],
  },
];
