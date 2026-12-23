/**
 * Boss sheets of WoW Forever raids. Facts (which bosses exist, their abilities, the hotfixes) come from the Warcraft Wiki
 * (warcraft.wiki.gg, CC BY-SA 4.0) and are rewritten here, with no number (damage values change with every hotfix); each sheet carries
 * the link to its wiki page and the date it was checked. A boss without a sheet is listed by name only. Never copy a wiki sentence.
 * This folder's texts are CC BY-SA 4.0 (see LICENSE.md), not MIT.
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
      {
        name: "Ravus and Darlissa",
        wiki: `${WIKI}Ravus_and_Darlissa`,
        checked: "2026-12-23",
        abilities: [
          { name: "Ravish", fr: "Capacité citée par le wiki, effet non décrit : à vérifier en jeu.", en: "Ability named by the wiki, effect not described: check in game." },
          { name: "Passion Nova", fr: "Capacité citée par le wiki, effet non décrit : à vérifier en jeu.", en: "Ability named by the wiki, effect not described: check in game." },
          { name: "Out With a Bang", fr: "Capacité citée par le wiki, effet non décrit : à vérifier en jeu.", en: "Ability named by the wiki, effect not described: check in game." },
        ],
        notes: [
          { fr: "Duo d'un incube (Ravus) et d'une succube (Darlissa). La fiche du wiki est très courte : aucune stratégie n'y est décrite.", en: "A duo of an incubus (Ravus) and a succubus (Darlissa). The wiki page is very short: no strategy is described." },
          { fr: "Des joueurs peuvent être charmés pendant le combat.", en: "Players can be charmed during the fight." },
        ],
        hotfix: { fr: "Le 16/12, la vie, les coups et les trois capacités ont été réduits, ainsi que le bonus de vie des joueurs charmés.", en: "On 16/12 health, melee and the three abilities were reduced, as was the health bonus of charmed players." },
      },
      {
        name: "Elder Tangleclaw",
        wiki: `${WIKI}Elder_Tangleclaw`,
        checked: "2026-12-23",
        abilities: [
          { name: "Crushing Waters", fr: "Capacité citée par le wiki, effet non décrit : à vérifier en jeu.", en: "Ability named by the wiki, effect not described: check in game." },
          { name: "Totems (terre, feu, vent, eau)", fr: "Quatre totems l'accompagnent ; le wiki ne décrit pas leur effet.", en: "Four totems accompany him; the wiki does not describe their effect." },
        ],
        notes: [
          { fr: "Furbolg du Barrow Deeps. Fiche du wiki quasi vide : à compléter avec une vidéo.", en: "A furbolg of Barrow Deeps. The wiki page is nearly empty: to be completed with a video." },
        ],
        hotfix: { fr: "Le 10/12, la vie du boss, celle des quatre totems et celle de Crushing Waters ont été réduites.", en: "On 10/12 the boss's health, that of the four totems and that of Crushing Waters were reduced." },
      },
      {
        name: "Del'lynar Songwood",
        wiki: `${WIKI}Del'lynar_Songwood`,
        checked: "2026-12-23",
        abilities: [
          { name: "Arcane Orb", fr: "Une orbe à tête chercheuse suit sa cible actuelle, blesse sur son passage, explose à l'arrivée et rend la cible plus sensible aux dégâts arcaniques.", en: "A homing orb follows his current target, hurts on the way, bursts on arrival and makes the target more vulnerable to arcane damage." },
          { name: "Inexorable Advance", fr: "Ses images l'entourent, puis il se téléporte à travers la salle en tirant des salves sur les joueurs proches d'une image ou de lui, en laissant une flaque.", en: "His images surround him, then he teleports across the room firing blasts at players near an image or him, leaving a pool behind." },
          { name: "Overflowing Mana", fr: "La flaque laissée par ses déplacements : elle blesse ceux qui restent dedans.", en: "The pool left by his movements: it hurts anyone standing in it." },
          { name: "Runic Tempest", fr: "Marque une cible d'une rune qui blesse les joueurs proches, par pulsations.", en: "Marks a target with a rune that hurts nearby players in pulses." },
          { name: "Time Stop", fr: "Fige le temps : tous les joueurs sont étourdis brièvement.", en: "Stops time: all players are briefly stunned." },
          { name: "Open Portal", fr: "Ouvre un portail ; le wiki n'en décrit pas l'effet.", en: "Opens a portal; the wiki does not describe its effect." },
        ],
        notes: [
          { fr: "L'orbe perd des charges à chaque cible touchée, mais jamais en dessous d'une.", en: "The orb loses charges each time it hits someone, but never below one." },
          { fr: "Entre le choix du mur et la téléportation, il y a un délai.", en: "There is a delay between his picking a wall and the teleport." },
        ],
        hotfix: { fr: "Le 16/12, vie, coups et dégâts de Runic Tempest et d'Arcane Orb ont baissé, et les délais de Runic Tempest et Inexorable Advance ont été allongés.", en: "On 16/12 health, melee and the damage of Runic Tempest and Arcane Orb dropped, and the delays of Runic Tempest and Inexorable Advance were lengthened." },
      },
      {
        name: "Sonya Darkhallow",
        wiki: `${WIKI}Sonya_Darkhallow`,
        checked: "2026-12-23",
        abilities: [
          { name: "Shadow Strike", fr: "Un poignard d'ombre blesse dans la durée, ralentit et retire une grande part de l'armure.", en: "A shadow dagger hurts over time, slows and strips much of the armour." },
          { name: "Fan of Knives", fr: "Lance des couteaux sur tous les ennemis proches pendant plusieurs secondes.", en: "Throws knives at all nearby enemies for several seconds." },
          { name: "Shadow Barrage", fr: "Salve de couteaux d'ombre sur les ennemis proches, qui laisse une flaque d'ombre.", en: "A volley of shadow knives at nearby enemies, leaving a shadow pool." },
          { name: "Enveloping Shadows", fr: "L'enveloppe, elle et les ennemis proches, d'ombres qui blessent dans la durée pendant qu'elle lance des couteaux.", en: "Wraps her and nearby enemies in damaging shadows while she throws knives." },
          { name: "Blink", fr: "Se téléporte sur un ennemi.", en: "Teleports to an enemy." },
          { name: "Forceful Kick", fr: "Coup de pied qui repousse la cible.", en: "A kick that knocks the target back." },
          { name: "Assimilate", fr: "Étourdit la cible et lui fait subir plus de dégâts.", en: "Stuns the target and makes it take more damage." },
          { name: "Avatar of Vengeance", fr: "Étourdit une cible, invoque un avatar et gagne des bonus de dégâts puis de défense.", en: "Stuns a target, summons an avatar and gains damage then defence bonuses." },
          { name: "Berserk", fr: "Augmente fortement sa vitesse d'attaque et ses dégâts physiques.", en: "Greatly raises her attack speed and physical damage." },
          { name: "Traps of Night", fr: "Capacité citée par le wiki, effet non décrit : à vérifier en jeu.", en: "Ability named by the wiki, effect not described: check in game." },
        ],
        notes: [
          { fr: "Boss de la Garde nocturne (les Veilleurs). La ressusciter ouvre l'accès à Umbrinoth, le boss secret.", en: "A Watcher boss. Resurrecting her opens the way to Umbrinoth, the secret boss." },
          { fr: "Plusieurs effets du wiki portent le même nom (Avatar of Vengeance) : fiche à confirmer en jeu.", en: "Several wiki effects share one name (Avatar of Vengeance): confirm in game." },
        ],
        hotfix: { fr: "Le 16/12, vie et coups réduits (avatar compris), Fan of Knives moins fort et plus rare ; le 18/12, correctifs du combat et du coffre.", en: "On 16/12 health and melee were reduced (avatar too), Fan of Knives weakened and slower; on 18/12 fixes to the fight and the chest." },
      },
      {
        name: "Umbrinoth",
        wiki: `${WIKI}Umbrinoth`,
        checked: "2026-12-23",
        abilities: [
          { name: "Infernal Slash", fr: "Coup de feu en cône frontal dont les dégâts sont répartis entre les touchés ; ceux-ci subissent ensuite plus de dégâts de la capacité.", en: "A frontal cone of fire split among those hit, who then take more damage from it." },
          { name: "Mark of Chaos", fr: "Brûle une cible et laisse du feu à son emplacement, puis fait apparaître un infernal à la fin.", en: "Burns a target and leaves fire at its spot, then summons an infernal at the end." },
          { name: "Mark of Doom", fr: "Marque une cible : la dissiper provoque une explosion d'ombre sur les alliés proches, sinon la cible meurt.", en: "Marks a target: dispelling it causes a shadow explosion on nearby allies, otherwise the target dies." },
          { name: "Marks of the Legion", fr: "Marque deux cibles (Doom et Chaos) jusqu'à dissipation ou fin de l'effet.", en: "Marks two targets (Doom and Chaos) until dispelled or expired." },
          { name: "Nether Tear", fr: "Ouvre un portail proche d'où sortent sans cesse des diablotins gangrenés.", en: "Opens a nearby portal that keeps sending fel imps." },
          { name: "Rain of Chaos", fr: "Pluie de feu brève sur une zone.", en: "A brief rain of fire over an area." },
        ],
        notes: [
          { fr: "Boss secret : il faut ressusciter le cadavre de Sonya Darkhallow pour ouvrir le passage.", en: "Secret boss: resurrect Sonya Darkhallow's corpse to open the passage." },
          { fr: "Des gangregardes et gangrechasseurs enragés apparaissent aussi pendant le combat.", en: "Enraged felguards and felhunters also appear during the fight." },
        ],
        hotfix: { fr: "Aucun correctif noté sur le wiki (ajouté au patch 1.60.1).", en: "No hotfix noted on the wiki (added in patch 1.60.1)." },
      },
    ],
  },
  {
    slug: "hyjal-summit",
    name: { fr: "Hyjal Summit", en: "Hyjal Summit" },
    players: 20,
    level: 60,
    wiki: `${WIKI}Hyjal_Summit_(instance)`,
    intro: {
      fr: "Raid à 20 joueurs, nouveau dans Forever : treize rencontres, jusqu'au Wild King. Les pages du wiki sont presque vides pour l'instant : les boss sont listés, leurs fiches arrivent quand le wiki (ou les vidéos) les détaillera.",
      en: "A 20-player raid, new in Forever: thirteen encounters, up to the Wild King. The wiki pages are nearly empty for now: the bosses are listed, their sheets come once the wiki (or videos) detail them.",
    },
    bosses: [
      "Bandalar, Summit Guardian",
      "Ancient of Decay",
      "Time-Lost Battalion",
      "Sylvestris Dusksong",
      "Old Gloomlurker",
      "Gharalis the Abyssal",
      "Kathris the Haunted",
      "Anara Chillwind",
      "Elder Minderel",
      "Tracker Stillwind",
      "Council of Thorns",
      "Nythus the Dreambound",
      "The Wild King",
    ],
  },
];
