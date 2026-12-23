/**
 * Boss sheets of WoW Forever raids. Facts (which bosses exist, their abilities, the hotfixes) come from the Warcraft Wiki
 * (warcraft.wiki.gg, CC BY-SA 4.0) and are rewritten here, with no number (damage values change with every hotfix); each sheet carries
 * the link to its wiki page and the date it was checked. A boss without a sheet is listed by name only. Never copy a wiki sentence.
 */
type Bi = { fr: string; en: string };
export type BossAbility = { name: string; fr: string; en: string };
export type BossSheet = {
  name: string;
  /** The wiki page this sheet was written from. */
  wiki: string;
  /** Date the wiki page was read (YYYY-MM-DD). */
  checked: string;
  abilities: BossAbility[];
  notes?: Bi[];
  /** Last hotfix change the wiki lists, in a few words. */
  hotfix?: Bi;
};
export type ForeverRaid = { slug: string; name: Bi; players: number; level: number; wiki: string; intro: Bi; bosses: (string | BossSheet)[] };

const WIKI = "https://warcraft.wiki.gg/wiki/";

export const FOREVER_RAIDS: ForeverRaid[] = [
  {
    slug: "barrow-deeps",
    name: { fr: "Barrow Deeps", en: "Barrow Deeps" },
    players: 10,
    level: 60,
    wiki: `${WIKI}Barrow_Deeps_(instance)`,
    intro: {
      fr: "Raid à 10 joueurs du mont Hyjal, nouveau dans Forever : neuf boss. Après Sonya Darkhallow, un passage caché mène au boss secret.",
      en: "A 10-player raid on Mount Hyjal, new in Forever: nine bosses. After Sonya Darkhallow, a hidden passage leads to the secret boss.",
    },
    bosses: [
      {
        name: "Chillhowl",
        wiki: `${WIKI}Chillhowl`,
        checked: "2026-12-23",
        abilities: [
          { name: "Rime Slam", fr: "Gros coup de givre sur une seule cible : le tank doit l'encaisser.", en: "Heavy frost hit on a single target: the tank must absorb it." },
          { name: "Furious Smash", fr: "Frappe de givre autour de lui : les corps à corps le sentent.", en: "Frost smash around him: melee players feel it." },
          { name: "Frigid Squall", fr: "Attire les joueurs proches vers lui pendant quelques secondes.", en: "Pulls nearby players toward him for a few seconds." },
          { name: "Blizzard", fr: "Zone de tempête qui blesse tant qu'on y reste : il faut en sortir.", en: "A storm zone that hurts while you stay in it: step out." },
          { name: "Snowdrift", fr: "Laisse une plaque de neige au sol qui fait des dégâts continus.", en: "Leaves a patch of snow that deals steady damage." },
          { name: "Snowlder Toss", fr: "Lance une boule de neige sur la position d'un ennemi, dégâts de zone.", en: "Throws a snowball at an enemy's spot, area damage." },
          { name: "Stalagmite Upheaval", fr: "Fait surgir une stalagmite sous une cible, dégâts à elle et à ceux qui l'entourent.", en: "Raises a stalagmite under a target, damaging it and those around it." },
          { name: "Bitter Cold", fr: "Augmente les dégâts que Chillhowl subit de Rime Slam.", en: "Increases the damage Chillhowl takes from Rime Slam." },
        ],
        hotfix: { fr: "Le 15/12, Stalagmite Upheaval a été affaibli.", en: "On 15/12, Stalagmite Upheaval was weakened." },
      },
      {
        name: "Khalith the Dreadspinner",
        wiki: `${WIKI}Khalith_the_Dreadspinner`,
        checked: "2026-12-23",
        abilities: [
          { name: "Fixate", fr: "Se fixe sur un joueur au hasard et le poursuit sans cesse.", en: "Locks onto a random player and chases them constantly." },
          { name: "Coiled Gallows", fr: "Si elle atteint le joueur fixé, elle l'enferme dans un cocon qui l'immobilise jusqu'à ce qu'il se libère.", en: "If she reaches the fixated player, she wraps them in a cocoon that holds them until they break free." },
          { name: "Paralyzing Venom", fr: "Étourdit brièvement la cible prise au piège.", en: "Briefly stuns the trapped target." },
          { name: "Enrage", fr: "Si Arrax meurt, elle devient bien plus rapide et frappe bien plus fort.", en: "If Arrax dies, she becomes much faster and hits much harder." },
        ],
        notes: [
          { fr: "Elle se combat avec Broodweaver Arrax : tuer Arrax en premier rend Khalith beaucoup plus dangereuse.", en: "She is fought alongside Broodweaver Arrax: killing Arrax first makes Khalith far more dangerous." },
        ],
        hotfix: { fr: "Les 10 et 16/12, sa vie a été réduite (et sa vitesse le 16/12).", en: "On 10 and 16/12 her health was reduced (and her speed on 16/12)." },
      },
      {
        name: "Amethrax",
        wiki: `${WIKI}Amethrax`,
        checked: "2026-12-23",
        abilities: [
          { name: "Crystal Breaker", fr: "Coup de poing de cristal en cône qui repousse tout ce qu'il touche.", en: "A cone-shaped crystal punch that knocks back everything it hits." },
          { name: "Geode Pulse", fr: "Explosion arcanique suivie de dégâts arcaniques sur la durée.", en: "An arcane blast followed by arcane damage over time." },
          { name: "Amethyst Attunement", fr: "Se lie aux cristaux d'améthyste proches.", en: "Attunes to nearby amethyst crystals." },
          { name: "Amethyst Expulsion", fr: "Libère l'énergie d'améthyste qu'il a stockée.", en: "Releases the amethyst energy he has stored." },
        ],
        notes: [
          { fr: "Les deux capacités d'améthyste dépendent des cristaux autour de lui.", en: "The two amethyst abilities depend on the crystals around him." },
          { fr: "Le wiki signale aussi des effets (Jagged Wounds, Unstable Amethyst) qu'il ne décrit pas : à vérifier en jeu.", en: "The wiki also mentions effects (Jagged Wounds, Unstable Amethyst) it does not describe: check in game." },
        ],
        hotfix: { fr: "Le 16/12, sa vie, ses coups et plusieurs capacités ont été réduits.", en: "On 16/12 his health, melee and several abilities were reduced." },
      },
      "Ravus and Darlissa",
      "Elder Tangleclaw",
      "Del'lynar Songwood",
      "Sonya Darkhallow",
      "Umbrinoth",
    ],
  },
];
