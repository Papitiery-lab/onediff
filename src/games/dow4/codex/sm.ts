import { L, building, commander, o, unit, w, type Building, type Commander, type Unit } from "./types";

/** Space Marines. Sources: Tao (tier lists, beta then patch 1.0.5), Bidal, Dawn of War Central, KING Art battle report. */
const F = "sm" as const;
const TAO = "Tao";
const DWC = "Dawn of War Central";

export const SM_UNITS: Unit[] = [
  unit(F, {
    id: "infiltrators", name: "Infiltrators", tier: "A", role: "harass", label: L("Éclaireurs furtifs", "Stealth scouts"), building: "sm-hq",
    cost: { req: 350, note: L("Environ 350 R : perdre un squad en rembourse 50 % (175 R).", "About 350 R: losing a squad refunds 50 % (175 R).") }, unc: ["cost"],
    squad: "2 au départ, 3 en Drop Pod", weapons: [w("Bolt rifle furtif", "ranged", "Dégâts à distance réduits une fois détectés", "Reduced ranged damage once spotted")],
    strong: [L("Les unités de départ des autres factions en 1 contre 1", "The starting units of other factions in 1v1")],
    weak: [L("Les Scarabs Necrons en mêlée (égalité)", "Necron Scarabs in melee (even)"), L("Un contre deux : l’avantage disparaît", "Two against one: the advantage is gone")],
    opinions: [
      o(TAO, "1.0.5", "On ne les renforce pas, on les garde en vie. Trois recherches gratuites (+1 armure, furtifs −25 % de dégâts à distance, +10 % de PV) donnent environ 33 % de réduction contre le tir.", "Do not reinforce them, keep them alive. Three free researches (+1 armor, stealth −25 % ranged damage, +10 % HP) give about 33 % less ranged damage."),
      o(DWC, "beta", "Deux squads au début, un troisième sur grande carte. Ils harcèlent les nœuds d’énergie et les postes d’écoute.", "Two squads early, a third on a big map. They harass power nodes and listening posts."),
    ],
  }),
  unit(F, {
    id: "intercessors", name: "Intercessors", tier: "S", role: "line", label: L("Ligne principale", "Core line"), building: "chapel-barracks",
    weapons: [
      w("Stalker Bolt Rifle", "ranged", "Longue portée, un peu mieux contre lourds et véhicules", "Long range, a little better against heavies and vehicles"),
      w("Autobolt Rifle", "ranged", "Courte portée, anti-infanterie", "Short range, anti-infantry"),
      w("Grenade Launcher", "ranged", "Puissance contre les hordes et les lourds", "Power against hordes and heavies"),
      w("Frag / Krak Grenades", "ranged", "Dégâts de zone, ignorent le couvert", "Area damage, ignore cover"),
    ],
    strong: [L("Les tourelles (Stalker Bolter, portée accrue)", "Turrets (Stalker Bolter, longer range)"), L("Les hordes Orks, Necrons et Mechanicus (lance-grenades)", "Ork, Necron and Mechanicus hordes (grenade launcher)")],
    weak: [L("Le Wurrboy Ork : trois Intercessors tués en deux tirs", "The Ork Wurrboy: three Intercessors dead in two shots")],
    opinions: [
      o(TAO, "1.0.5", "Toujours nécessaires. Stalker Bolter, lance-grenades et pistolet à plasma les rendent imbattables à distance. Jusqu’à trois squads lancent leurs Frag Grenades ensemble et percent vite un poste d’écoute.", "Always needed. Stalker Bolter, grenade launcher and plasma pistol make them unbeatable at range. Up to three squads throw Frag Grenades together and break a listening post fast."),
      o("Bidal", "beta", "Contre les Orks : bolters automatiques, épée énergétique et lance-flammes (bonus contre les unités légères).", "Against Orks: autobolts, power sword and flamer (bonus against light units)."),
    ],
    armor: "4 (6 avec la recherche)",
  }),
  unit(F, {
    id: "assault-intercessors", name: "Assault Intercessors", tier: "B", role: "melee", label: L("Mêlée avec Jump Pack", "Melee with Jump Pack"), building: "chapel-barracks",
    weapons: [w("Jump Pack", "melee", "Saut à distance ou sur place pour renverser un combat", "Jump at range or in place to turn a fight"), w("Surcharge plasma", "ranged", "Dégâts de zone", "Area damage")],
    strong: [L("Les tireurs isolés : ils les bloquent au corps à corps", "Lone shooters: they lock them in melee"), L("Le miroir SM et les Orks", "The SM mirror and Orks")],
    weak: ["bladeguard-veterans", "meganobz", L("Deux squads de Ruststalkers", "Two Ruststalker squads"), L("Mechanicus et Necrons", "Mechanicus and Necrons")],
    opinions: [o(TAO, "1.0.5", "Un soutien, pas une armée. C’est le Jump Pack qui les rend bons ; à produire en réserve et à larguer au début d’un combat.", "Support, not an army. The Jump Pack is what makes them good; produce them in reserve and drop them at the start of a fight.")],
  }),
  unit(F, {
    id: "eliminators", name: "Eliminators", tier: "D", role: "ranged", label: L("Trio de snipers", "Sniper trio"), building: "",
    squad: "3", weapons: [w("Lasfusil", "ranged", "Moins bon contre léger, meilleur contre le reste", "Worse against light, better against the rest"), w("Bolt carbine", "ranged", "Pour un membre du trio", "For one member of the trio")],
    strong: [], weak: [L("Peu de PV : à garder à distance et furtifs", "Low HP: keep them at range and hidden")],
    opinions: [
      o(TAO, "1.0.5", "Trop chers (plus de 110 R par perte) pour peu de dégâts, et il faut les déployer : un Intercessors équipé fait mieux.", "Too expensive (over 110 R per loss) for little damage, and they need setting up: an equipped Intercessors does better."),
      o("Revue de toutes les unités", "beta", "Un trio de « mini-Cyrus » : snipers à peu de PV, à garder furtifs.", "A trio of “mini-Cyrus”: low-HP snipers, keep them hidden."),
    ],
    unc: ["cost"], aka: ["Eradicator (nom confondu dans certaines sources)"],
  }),
  unit(F, {
    id: "bladeguard-veterans", name: "Bladeguard Veterans", tier: "S", role: "melee", label: L("Mêlée d’élite", "Elite melee"), building: "sanctum", ver: "1.0.5",
    hp: "~800 par membre", armor: "Forte, 5 de pénétration", squad: "3",
    weapons: [w("Marteau et épée", "melee", "Mêlée pure, aucune attaque à distance, aucune amélioration", "Pure melee, no ranged attack, no upgrades")],
    strong: [L("Les Beast Snagga Boyz Orks", "Ork Beast Snagga Boyz"), L("Le miroir SM", "The SM mirror"), L("Les Rust Stalkers Mechanicus", "Mechanicus Rust Stalkers")], weak: [L("Montée en puissance tardive : il faut le Sanctum", "Late power spike: needs the Sanctum")],
    opinions: [
      o(TAO, "1.0.5", "Tanky, très gros dégâts, 50 % d’invulnérable. Indispensables contre les Orks et en miroir. Attachés à n’importe quel commandant, ils le rendent presque immortel.", "Tanky, very high damage, 50 % invulnerable. Essential against Orks and in the mirror. Attached to any commander they make it nearly immortal."),
      o("Revue de toutes les unités", "beta", "« Sans doute la meilleure unité de mêlée du jeu » : 50 % d’invulnérable et énormément de PV pour trois membres.", "“Probably the best melee unit in the game”: 50 % invulnerable and a lot of HP for three models."),
    ],
  }),
  unit(F, {
    id: "eradicators", name: "Eradicators", tier: "D", role: "armor", label: L("Anti-blindés melta", "Melta anti-armor"), building: "sanctum", ver: "1.0.5",
    hp: "900 au total (3 membres)", unc: ["hp"], squad: "3", cost: { note: L("Plus de 110 R par perte. Réserve moins chère depuis le patch 1.0.5.", "Over 110 R per loss. Cheaper reserve since patch 1.0.5.") },
    weapons: [w("Heavy Melta Rifles", "ranged", "Anti-gros et anti-véhicules, il faut se placer pour tirer", "Anti-heavy and anti-vehicle, must set up to fire")],
    strong: [L("Les gros véhicules et les commandants", "Big vehicles and commanders")], weak: [L("Inutile si l’adversaire n’a pas de véhicules", "Useless if the opponent has no vehicles"), L("Ne tirent pas en mouvement", "Cannot fire on the move")],
    opinions: [o(TAO, "1.0.5", "Trop chers et trop lents à mettre en place : il préfère un Intercessors équipé. Utiles seulement si l’adversaire sort des véhicules : il faut lire la partie.", "Too expensive and slow to set up: he prefers an equipped Intercessors. Only useful if the opponent builds vehicles: you must read the game."), o(TAO, "beta", "Classés B en bêta : ils font leur travail contre véhicules et structures.", "Rated B in the beta: they do their job against vehicles and structures.")],
  }),
  unit(F, {
    id: "terminators", name: "Terminators", tier: "C", role: "line", label: L("Infanterie d’élite lente", "Slow elite infantry"), building: "sanctum", ver: "1.0.5",
    hp: "Plus de 3 000 par squad", armor: "Élevée, forte pénétration", cost: { cp: 8, note: L("Appel du Company Master : 8 points de commandement, sans réquisition. Sanctum : 500 R + amélioration.", "Company Master call: 8 command points, no requisition. Sanctum: 500 R + upgrade.") },
    weapons: [w("Assault Cannon", "ranged", "Cibles de valeur, commandants, véhicules", "High-value targets, commanders, vehicles"), w("Heavy Flamer", "ranged", "Contre les hordes", "Against hordes")],
    strong: [L("Cibles de valeur (canon d’assaut)", "High-value targets (assault cannon)")], weak: [L("Très lents : faciles à toucher avec un stratagème de zone", "Very slow: easy to hit with an area stratagem")],
    opinions: [
      o(TAO, "1.0.5", "Version Sanctum jugée trop chère : il préfère deux ou trois Bladeguard. La version appelée par le Company Master est acceptable mais fragile et tardive.", "The Sanctum version is too expensive: he prefers two or three Bladeguard. The Company Master call is fine but fragile and late."),
      o(TAO, "beta", "Classés S/A en bêta, avant la baisse des coûts de réserve du patch 1.0.5.", "Rated S/A in the beta, before the reserve cost cut of patch 1.0.5."),
    ],
  }),
  unit(F, {
    id: "outriders", name: "Outriders", tier: "S", role: "harass", label: L("Motos", "Bikes"), building: "armory", ver: "1.0.5",
    hp: "1 950 pour 3 motos (~650 chacune)", squad: "3",
    weapons: [w("Charge de moto", "melee", "Mêlée principale", "Main melee"), w("Tir de bord", "ranged", "Attaque à distance secondaire", "Secondary ranged attack")],
    strong: [L("Les tireurs lents (Necrons, Orks) et les unités en retraite", "Slow shooters (Necrons, Orks) and retreating units"), "chaplain"],
    weak: [L("Les petites cartes : coûts de renfort trop lourds", "Small maps: reinforcement costs are too heavy"), L("Mechanicus sur carte à goulots", "Mechanicus on a choke-point map")],
    opinions: [
      o(TAO, "1.0.5", "« Trop de cheese » : la méta actuelle en miroir. Un squad menace, deux finissent les retraites, trois sont un all-in. Énorme valeur sur grande carte, surtout avec le Chaplain.", "“Too much cheese”: the current mirror meta. One squad threatens, two finish retreats, three is an all-in. Huge value on big maps, especially with the Chaplain."),
      o(DWC, "beta", "Le « bike rush » (Chaplain, Outriders, Hammerfall Bunkers) gagne contre l’IA en Domination : les Outriders attaquent les tireurs, qui ne peuvent rien contre une mêlée rapide.", "The bike rush (Chaplain, Outriders, Hammerfall Bunkers) beats the AI in Domination: Outriders hit the shooters, who cannot answer fast melee."),
    ],
  }),
  unit(F, {
    id: "invictor", name: "Invictor Tactical Warsuit", tier: "B", role: "armor", label: L("Petit Dreadnought rapide", "Fast baby Dreadnought"), building: "chapel-barracks", ver: "1.0.5",
    weapons: [w("Lance-flammes", "ranged", "Courte portée, anti-infanterie", "Short range, anti-infantry"), w("Autocannon", "ranged", "Anti-blindés, plus longue portée", "Anti-armor, longer range"), w("Grenade barrage", "ranged", "Capacité", "Ability")],
    strong: [], weak: [L("Fragile", "Fragile")],
    opinions: [o(TAO, "1.0.5", "Un véhicule précoce, bon mais jamais suffisant pour gagner : il préfère un Gladiator.", "An early vehicle, good but never enough to win: he prefers a Gladiator.")],
    aka: ["Invictor"],
  }),
  unit(F, {
    id: "redemptor", name: "Redemptor Dreadnought", tier: "C", role: "armor", label: L("Dreadnought", "Dreadnought"), building: "armory", ver: "1.0.5",
    hp: "800 PV de plus que l’Invictor", unc: ["hp"], cost: { note: L("Réserve moins chère depuis le patch 1.0.5.", "Cheaper reserve since patch 1.0.5.") },
    weapons: [w("Macro Plasma Incinerator", "ranged", "Zone, quand l’ennemi sort des véhicules", "Area, when the enemy fields vehicles"), w("Frag Grenades", "ranged", "Capacité", "Ability")],
    strong: [], weak: [L("Arrive trop tard : il faut l’Armory", "Arrives too late: needs the Armory")],
    opinions: [o(TAO, "1.0.5", "Classé C : un Outriders ou un Gladiator rapide fait mieux.", "Rated C: an Outriders or a quick Gladiator does better."), o(TAO, "beta", "Classé A en bêta : le premier véhicule recommandé, très résistant.", "Rated A in the beta: the recommended first vehicle, very sturdy.")],
    aka: ["Redemptor"],
  }),
  unit(F, {
    id: "gladiator-reaper", name: "Gladiator Reaper", tier: "A", role: "armor", label: L("Char anti-infanterie", "Anti-infantry tank"), building: "armory", ver: "1.0.5",
    hp: "~7 000 (5 000 à 5 500 dans d’autres sources)", armor: "9", unc: ["hp"],
    weapons: [w("Canons Reaper", "ranged", "DPS constant et fiable contre les vagues d’infanterie", "Steady, reliable DPS against infantry waves")],
    strong: [L("Les vagues d’infanterie", "Infantry waves")], weak: ["rust-stalkers"],
    opinions: [o(TAO, "1.0.5", "Produit en environ 30 s, plutôt rapide pour un char. C’est son premier char, suivi d’un Executioner.", "Built in about 30 s, quick for a tank. His first tank, followed by an Executioner.")],
  }),
  unit(F, {
    id: "repulsor-executioner", name: "Repulsor Executioner", tier: "S", role: "armor", label: L("Char lourd", "Heavy tank"), building: "armory", ver: "1.0.5",
    hp: "~8 000 à 8 400", armor: "10 (pénétration 8)", cost: { req: 900, power: 80, note: L("700 R + 80 P, puis 200 R d’équipement : plus de 900 R.", "700 R + 80 P, then 200 R of upgrade: over 900 R.") },
    weapons: [w("Macro Plasma Incinerator", "ranged", "Surcharge plasma, quasi 100 % de précision avec l’amélioration", "Plasma overcharge, near 100 % accuracy with the upgrade"), w("Heavy Laser Destroyer", "ranged", "Polyvalent", "Versatile"), w("Grenade barrage", "ranged", "Capacité", "Ability")],
    strong: [L("Tout, selon Tao : mobile pour sa taille", "Everything, per Tao: mobile for its size")], weak: [L("Cher : unité de fin de partie", "Costly: a late-game unit")],
    opinions: [o(TAO, "1.0.5", "« Meilleur char actuel » : le Scorpius Mechanicus a environ 4 500 PV et le Gladiator environ 7 000. À toujours avoir en fin de partie.", "“Best tank right now”: the Mechanicus Scorpius has about 4,500 HP and the Gladiator about 7,000. Always have one late.")],
  }),
];

export const SM_COMMANDERS: Commander[] = [
  commander(F, {
    id: "chaplain", name: "Chaplain", tier: "S", label: L("Commandant moto", "Bike commander"), ver: "1.0.5",
    hp: "~1 600", invuln: "20 %", weapons: [w("Crozius", "melee", "Mêlée surtout, tir possible", "Mostly melee, ranged possible")],
    gear: [L("Battlecry : Armor of Contempt pour toute l’armée avant l’engagement, puis reculer pour recharger", "Battlecry: Armor of Contempt for the whole army before the fight, then fall back to recharge"), L("Passif : dégâts et Armor of Contempt des unités proches", "Passive: damage and Armor of Contempt for nearby units")],
    stratagem: L("Réduit tous les dégâts subis par l’armée", "Reduces all damage the army takes"),
    strong: ["outriders", L("Les unités en retraite", "Retreating units")], weak: [L("Perd de la valeur en fin de partie face à un commandant de première ligne", "Loses value late against a frontline commander"), L("Piégé par une exécution : il ne peut plus fuir", "Trapped by an execution: cannot flee")],
    opinions: [o(TAO, "1.0.5", "« Meilleure unité SM de loin » : rapide, tanky, débuffe l’ennemi. Attaché à des Outriders (même vitesse), il harcèle les flancs.", "“By far the best SM unit”: fast, tanky, debuffs the enemy. Attached to Outriders (same speed) he harasses flanks."), o("Revue de toutes les unités", "beta", "Sur moto, 20 % d’invulnérable, surtout mêlée.", "On a bike, 20 % invulnerable, mostly melee.")],
  }),
  commander(F, {
    id: "captain-cyrus", name: "Captain Cyrus", tier: "A", label: L("Capitaine sniper", "Sniper captain"), ver: "1.0.5",
    hp: "~800", weapons: [w("Instigator bolter", "ranged", "« Vraie arme de sniper »", "“A real sniper weapon”"), w("Combi Plasma Bolter", "ranged", "Dégâts de zone, surcharge", "Area damage, overcharge"), w("Bolt carbine", "ranged", "Courte portée, meilleur contre l’infanterie", "Short range, better against infantry")],
    gear: [L("Furtif, pièges, éclaireur", "Stealthy, traps, scout"), L("Battle Honors : niveau 2 puis capacité qui tue d’un coup des Intercessors", "Battle Honors: level 2 then an ability that one-shots Intercessors")],
    stratagem: L("Selon l’équipement choisi (voir Strategium)", "Depends on the chosen gear (see Strategium)"), cost: { note: L("Le moins cher des commandants SM.", "The cheapest SM commander.") },
    strong: [L("Les squads à distance", "Ranged squads")], weak: [L("Aucun blocage : meurt vite", "No block chance: dies fast"), L("Inutile s’il est bloqué en mêlée", "Useless if locked in melee"), "chaplain"],
    opinions: [o(TAO, "1.0.5", "Classé A (C en bêta) : sniper très fragile, facile à rattraper par un Chaplain.", "Rated A (C in the beta): a very fragile sniper, easy to catch with a Chaplain.")],
  }),
  commander(F, {
    id: "chief-librarian", name: "Chief Librarian", tier: "C", label: L("Psyker commandant", "Psyker commander"), ver: "1.0.5",
    hp: "~2 000", weapons: [w("Arme psy", "ranged", "Caster, bon en mêlée", "Caster, good in melee")],
    gear: [L("Boucliers psy et buffs pour lui et l’unité rattachée", "Psy shields and buffs for himself and the attached unit"), L("Deux « nukes » qui peuvent anéantir des squads", "Two nukes that can wipe squads")],
    stratagem: L("Révèle toutes les unités ennemies un court instant (fort en 2v2 et 3v3)", "Reveals every enemy unit for a moment (strong in 2v2 and 3v3)"),
    strong: [L("Les squads regroupées (nukes)", "Clumped squads (nukes)")], weak: [L("Ses deux nukes sont annulées si on le bloque en mêlée", "Both nukes are cancelled if he is locked in melee")],
    opinions: [o(TAO, "1.0.5", "Classé C (A en bêta) : le stratagème est faible en 1v1 ; à éviter.", "Rated C (A in the beta): the stratagem is weak in 1v1; avoid.")],
  }),
  commander(F, {
    id: "company-master", name: "Company Master", tier: "B", label: L("Commandant en armure Terminator", "Terminator-armor commander"), ver: "1.0.5",
    hp: "~3 000", invuln: "15 %", weapons: [w("Épée énergétique", "melee", "Anti-infanterie", "Anti-infantry"), w("Canon d’assaut", "ranged", "À distance", "Ranged"), w("Marteau et bouclier", "melee", "Plus tanky", "Tankier")],
    gear: [L("Buff de dégâts de mêlée", "Melee damage buff"), L("Attaché à des Terminators ou Bladeguard : presque intuable", "Attached to Terminators or Bladeguard: nearly unkillable")],
    stratagem: L("Appelle un squad de Terminators partout pour 8 points de commandement (3 squads), sans coût de réquisition", "Calls a Terminator squad anywhere for 8 command points (3 squads), no requisition cost"), cost: { cp: 8 },
    strong: ["terminators"], weak: [L("Très lent, présence faible sur le terrain", "Very slow, low presence on the field")],
    opinions: [o(TAO, "1.0.5", "Classé B (A en bêta) : surclassé par le Chaplain et le Captain, sa valeur est l’appel de Terminators. Contre les Necrons sur petite carte : Intercessors en continu, appel de Terminators à 8 PC, puis Hammerfall Bunkers vers les galeries de résurrection.", "Rated B (A in the beta): outclassed by the Chaplain and Captain, his value is the Terminator call. Against Necrons on a small map: constant Intercessors, Terminator call at 8 CP, then Hammerfall Bunkers toward the resurrection galleries.")],
  }),
];

export const SM_BUILDINGS: Building[] = [
  building(F, {
    id: "sm-hq", name: "Headquarters", bk: "hq", label: L("QG", "HQ"), ver: "beta",
    produces: ["infiltrators", "chaplain", "captain-cyrus", "chief-librarian", "company-master"], researches: [L("Départ : deux squads d’Infiltrators", "Start: two Infiltrator squads")],
    opinions: [o("KING Art", "beta", "Les Space Marines produisent en réserve et construisent sans bâtisseur : le bâtiment est largué d’orbite près du front.", "Space Marines produce in reserve and build without a builder: the building is dropped from orbit near the front.")],
  }),
  building(F, {
    id: "chapel-barracks", name: "Chapel Barracks", bk: "production", label: L("Caserne", "Barracks"), cost: { req: 200 },
    produces: ["intercessors", "assault-intercessors", "infiltrators", "invictor"],
    researches: [L("Enhanced Physiology : armure des Infiltrators et Intercessors", "Enhanced Physiology: Infiltrator and Intercessor armor"), L("Vanguard Tactics : −20 % de dégâts à distance pour les unités furtives", "Vanguard Tactics: −20 % ranged damage for stealth units"), L("Take and Hold : vitesse de capture +100 %", "Take and Hold: +100 % capture speed")],
    opinions: [o(DWC, "beta", "Le premier bâtiment des builds agressifs : les trois recherches sont gratuites, seul le temps compte. À choisir avant la fin de la construction.", "The first building of aggressive builds: the three researches are free, only time matters. Pick before construction ends.")],
  }),
  building(F, {
    id: "sanctum", name: "Sanctum", bk: "tech", label: L("Élite et antichar", "Elite and anti-armor"), cost: { req: 500, note: L("500 R, plus l’amélioration.", "500 R, plus the upgrade.") },
    produces: ["bladeguard-veterans", "eradicators", "terminators"],
    researches: [L("+50 % d’Armor of Contempt pour toute l’infanterie SM", "+50 % Armor of Contempt for all SM infantry"), L("Burning Hatred, puis Heroes of the Chapter", "Burning Hatred, then Heroes of the Chapter")],
    opinions: [o("Bidal", "beta", "Donne des recherches utiles même si on ne joue pas ses unités.", "Gives useful researches even if you do not play its units.")],
  }),
  building(F, {
    id: "armory", name: "Armory", bk: "production", label: L("Véhicules et motos", "Vehicles and bikes"), cost: { note: L("Cher : le chiffre exact manque.", "Costly: exact figure missing.") }, unc: ["cost"],
    produces: ["outriders", "redemptor", "gladiator-reaper", "repulsor-executioner"], researches: [],
    opinions: [o(DWC, "beta", "Elle coûte cher et retarde les véhicules : contre le Mechanicus il faut aller aux chars plus tôt.", "It is costly and delays vehicles: against the Mechanicus go to tanks earlier.")],
  }),
  building(F, {
    id: "auspex-shrine", name: "Auspex Shrine", bk: "economy", label: L("Amélioration de point de réquisition", "Requisition point upgrade"), cost: { req: 50, power: 15, note: L("Niveau 1 : 50 R + 15 P. Le niveau 3 demande 15 P.", "Level 1: 50 R + 15 P. Level 3 needs 15 P.") },
    produces: [], researches: [L("Niveau 2 : arme montée qui défend le point", "Level 2: mounted weapon that defends the point")],
    opinions: [o("Blue Inferno", "beta", "Les SM peuvent en spammer au début, contrairement au Mechanicus.", "SM can spam them early, unlike the Mechanicus."), o(DWC, "beta", "Alterner squads et Auspex Shrines : un point pris par l’ennemi fait perdre l’investissement.", "Alternate squads and Auspex Shrines: a point taken by the enemy loses the investment.")],
  }),
  building(F, {
    id: "strategium", name: "Strategium", bk: "tech", label: L("Stratagèmes et recherches", "Stratagems and research"), requires: L("5 de Power", "5 Power"),
    produces: [], researches: [L("Not One Backwards Step : renforce la mêlée", "Not One Backwards Step: strengthens melee"), L("Infiltrated Comms Array : accès aux stratagèmes", "Infiltrated Comms Array: access to stratagems"), L("Supprime le délai de déploiement des bâtiments éloignés", "Removes the deployment delay of distant buildings"), L("Réduction des dégâts de mêlée", "Melee damage reduction")],
    opinions: [o("KING Art", "beta", "Le bombardement orbital est le stratagème le plus fort, mais il touche aussi ses propres unités.", "Orbital bombardment is the strongest stratagem, but it also hits your own units.")],
  }),
  building(F, {
    id: "thunderhawk-relay", name: "Thunderhawk Relay", bk: "tech", label: L("Relais de réserve", "Reserve relay"),
    produces: [], researches: [L("Retire une squad du terrain et la redéploie en pleine santé, sans renfort à payer", "Pulls a squad off the field and redeploys it at full health, no reinforcement to pay")],
    opinions: [o(DWC, "beta", "Gros gain avec Terminators et Bladeguard, et sert à repositionner l’armée ; si le relais est détruit, les unités dedans sont perdues.", "Big gain with Terminators and Bladeguard, and repositions the army; if the relay dies the units inside are lost."), o(TAO, "1.0.5", "Décevant : le « renfort gratuit » coûte du temps ; il préfère payer 63 R par Marine perdu.", "Disappointing: the “free reinforcement” costs time; he prefers paying 63 R per lost Marine.")],
  }),
  building(F, {
    id: "hammerfall-bunker", name: "Hammerfall Bunker", bk: "defense", label: L("Bunker largué", "Dropped bunker"), cost: { power: 80, note: L("Environ 80 P : il manque souvent de Power.", "About 80 P: Power is often short.") }, unc: ["cost"],
    produces: [], researches: [],
    opinions: [o(DWC, "beta", "Sans entretien, il tient un point ou punit une plongée ; ne pas en poser deux trop près : un stratagème adverse en détruit deux d’un coup.", "No upkeep, holds a point or punishes a dive; do not place two too close: an enemy stratagem destroys both.")],
  }),
];
