import { L, building, commander, o, unit, w, type Building, type Commander, type Unit } from "./types";

/** Orks. Sources: Blue Inferno (tier list, last closed beta), Dawn of War Central, SC2 pro, Bidal, KING Art battle report. */
const F = "ork" as const;
const BI = "Blue Inferno";

export const ORK_UNITS: Unit[] = [
  unit(F, {
    id: "gretchin", name: "Gretchin", tier: "B", role: "support", label: L("Bâtisseurs et scouts jetables", "Disposable builders and scouts"), building: "mega-boss-bunker",
    cost: { req: 50, upkeep: 1, note: L("Remboursement de la moitié à la mort. Entretien de 1 R/min, le plus bas du jeu.", "Half refunded on death. 1 R/min upkeep, the lowest in the game.") },
    weapons: [], strong: [L("Capturer les nœuds d’énergie d’un joueur qui s’éloigne de son générateur", "Capturing the power nodes of a player who strays from his generator")], weak: [L("Presque aucun dégât", "Almost no damage")],
    opinions: [
      o(BI, "beta", "Ils se faufilent derrière l’ennemi pour poser un bâtiment (mur, couverture, bannière) ou capturer ses Power Nodes ; un seul bâtiment dans le dos peut gagner la partie. Ce ne sont pas les seuls bâtisseurs : toute l’infanterie Ork construit.", "They sneak behind the enemy to drop a building (wall, cover, banner) or capture his Power Nodes; one building in the back can win the game. They are not the only builders: all Ork infantry builds."),
      o("Dawn of War Central", "beta", "Départ avec un squad de Gretchin : capturer un point puis construire bannières et bâtiments, sans les garder trop longtemps en capture.", "Start with a Gretchin squad: capture a point then build banners and buildings, without leaving them capturing too long."),
    ],
  }),
  unit(F, {
    id: "mek-boy", name: "Mek Boy", tier: "C", role: "support", label: L("Bâtisseur de combat et réparateur", "Combat builder and repairer"), building: "",
    cost: { req: 75 }, weapons: [], strong: [L("Répare les Gun Wagons : ils deviennent presque invincibles", "Repairs Gun Wagons: they become nearly invincible")], weak: [L("Pas indispensable", "Not essential")],
    opinions: [o(BI, "beta", "Haut de C : le meilleur bâtisseur, il suit l’armée et répare, surtout les Gun Wagons.", "High C: the best builder, follows the army and repairs, especially Gun Wagons."), o(BI, "beta", "Un ou deux Mek Boys suffisent pour réparer un Gorkanaut.", "One or two Mek Boys are enough to repair a Gorkanaut.")],
    aka: ["Mekboy"],
  }),
  unit(F, {
    id: "shoota-boyz", name: "Shoota Boyz", tier: "A", role: "line", label: L("Infanterie à distance bon marché", "Cheap ranged infantry"), building: "boyz-fort",
    squad: "10 à 20 en nombre", weapons: [w("Shootas", "ranged", "Tous tirent en même temps", "All fire at the same time"), w("Burner / Big Shoota", "ranged", "Améliorations d’équipement", "Wargear upgrades")],
    strong: [L("Vague de Waaagh! à plusieurs squads", "A Waaagh! wave with several squads")], weak: [L("Faibles seuls, surtout face aux Infiltrators SM", "Weak alone, especially against SM Infiltrators")],
    opinions: [o(BI, "beta", "A+ : un peu au-dessus des Sluggers, idéal en vague de Waaagh!. Gratuits au Waaagh! maximum.", "A+: a little above Sluggers, ideal in a Waaagh! wave. Free at maximum Waaagh!."), o("Dawn of War Central", "beta", "Départ avec un squad : évite les combats défavorables avant d’avoir des renforts.", "Start with one squad: avoid bad fights before you have reinforcements.")],
    aka: ["Shootas", "Shooters"],
  }),
  unit(F, {
    id: "slugga-boyz", name: "Slugga Boyz", tier: "A", role: "melee", label: L("Mêlée bon marché qui bloque", "Cheap blocking melee"), building: "boyz-fort",
    squad: "10 à 20 en nombre", weapons: [w("Sluggas et hachoirs", "melee", "Mêlée qui bloque les tireurs", "Melee that locks shooters")],
    strong: [L("Bloquer les tireurs SM ou Mechanicus", "Locking SM or Mechanicus shooters")], weak: [L("Trop chers avant la réduction de Waaagh!", "Too expensive before the Waaagh! discount")],
    opinions: [o(BI, "beta", "« Piège à débutants » au début, gratuits à Waaagh! maximum : à jouer par 10 à 20 en vague de timing en fin de partie. Excellents pour bloquer.", "A beginner trap early, free at maximum Waaagh!: play 10 to 20 in a late timing wave. Excellent blockers.")],
    aka: ["Sluggers", "Sluggas"],
  }),
  unit(F, {
    id: "storm-boyz", name: "Storm Boyz", tier: "B", role: "harass", label: L("Spécialistes d’atterrissage", "Landing specialists"), building: "boyz-fort",
    cost: { req: 220 }, unc: ["cost"], weapons: [w("Rocket Jump", "melee", "Traversée de la carte, plongée sur l’arrière", "Cross the map, dive on the rear")],
    strong: [L("Cibles isolées à l’arrière", "Isolated targets in the rear")], weak: [L("Upkeep et énergie plus élevés que les Beast Snagga", "Higher upkeep and power than Beast Snagga")],
    opinions: [o(BI, "beta", "B : environ 220 R contre 150 R pour les Beast Snagga, juste sous les Gretchins.", "B: about 220 R against 150 R for Beast Snagga, just below Gretchin."), o("Dawn of War Central", "beta", "Débloqués tôt par le Waaagh!, avec les Meganobz.", "Unlocked early by Waaagh!, with the Meganobz.")],
  }),
  unit(F, {
    id: "beast-snagga-boyz", name: "Beast Snagga Boyz", tier: "S", role: "line", label: L("Cœur d’armée", "Army core"), building: "beast-snagga-hut",
    cost: { req: 150 }, hp: "~3 000 (environ le double des Sluggers)", unc: ["hp"], squad: "20 à mi-partie",
    weapons: [w("Thump Guns", "ranged", "Anti-blindés", "Anti-armor"), w("Mêlée", "melee", "Sluggers plus tanky", "Tankier Sluggers")],
    strong: [L("Les blindés (Thump Guns)", "Armor (Thump Guns)")], weak: ["bladeguard-veterans"],
    opinions: [o(BI, "beta", "S : « l’unité la plus forte la plupart du temps ». Moins chers que Sluggers, Shooters et Storm Boyz, ils gagnent beaucoup d’XP car engagés tôt. À caler sur les paliers de recherche (armure, pénétration) : c’est le timing.", "S: “the strongest unit most of the time”. Cheaper than Sluggers, Shooters and Storm Boyz, they earn a lot of XP by fighting early. Time them on research steps (armor, penetration): that is the timing.")],
  }),
  unit(F, {
    id: "squig-hog-riders", name: "Squig Hog Riders", tier: "S", role: "harass", label: L("Cavalerie, la seule du jeu", "Cavalry, the only one in the game"), building: "squig-hog-pen",
    cost: { req: 180, power: 20 }, weapons: [w("Javelots explosifs", "ranged", "Puissants contre véhicules et structures, mais imprécis", "Strong against vehicles and structures, but imprecise")],
    strong: [L("Les générateurs, la capture et la Requisition adverse", "Generators, capturing and enemy Requisition"), "onager-dunecrawler"], weak: [L("Javelots imprécis", "Imprecise javelins")],
    opinions: [
      o(BI, "beta", "S, tout en haut : « le goat de l’armée ». Très rapides, ils harcèlent les générateurs et ruinent la Requisition et l’énergie adverses.", "S, top of the list: “the army’s goat”. Very fast, they harass generators and wreck enemy Requisition and Power."),
      o("SC2 pro", "beta", "Les Squig Hog Riders (« pig boys ») sont au cœur du pig build : trois squads avant le commandant.", "Squig Hog Riders (“pig boys”) are the core of the pig build: three squads before the commander."),
    ],
    aka: ["Squighog Boyz", "Pig boys"],
  }),
  unit(F, {
    id: "meganobz", name: "Meganobz", tier: "B", role: "melee", label: L("Mêlée blindée", "Armored melee"), building: "boyz-fort",
    cost: { req: 360 }, unc: ["cost"], weapons: [w("Combi rocket launcher", "ranged", "Anti-véhicule", "Anti-vehicle"), w("Combi scorcher", "ranged", "Courte portée, anti-infanterie", "Short range, anti-infantry")],
    strong: [L("Les Rust Stalkers et les Assault Intercessors", "Rust Stalkers and Assault Intercessors")], weak: [L("Très lents : ils fixent le rythme de l’armée", "Very slow: they set the army’s pace"), L("Manquent de burst", "Lack burst")],
    opinions: [o(BI, "beta", "Bas de B : il en construit presque à chaque partie malgré tout.", "Low B: he builds some in almost every game anyway.")],
    aka: ["Mega Nobz"],
  }),
  unit(F, {
    id: "flash-gitz", name: "Flash Gitz", tier: "A", role: "ranged", label: L("Meilleurs tireurs Orks", "Best Ork shooters"), building: "boyz-fort",
    cost: { req: 220 }, unc: ["cost"], weapons: [w("Snazzguns", "ranged", "Forte pénétration, bons contre les véhicules, portée limitée", "High penetration, good against vehicles, limited range")],
    strong: [L("Les véhicules", "Vehicles"), L("En couverture, presque impossibles à sniper", "In cover, nearly impossible to snipe")], weak: [L("Lents, à protéger", "Slow, need protecting"), L("Les Assault Intercessors qui sautent dessus", "Assault Intercessors jumping on them")],
    opinions: [o(BI, "beta", "A : juste sous les Shooters ; bon tireur de base, lent.", "A: just below Shooters; a good base shooter, slow."), o("Revue de toutes les unités", "beta", "La meilleure unité à distance Ork.", "The best Ork ranged unit.")],
  }),
  unit(F, {
    id: "bomb-squigs", name: "Bomb Squigs", tier: "C", role: "harass", label: L("Squigs kamikazes", "Kamikaze Squigs"), building: "bomb-squig-pen",
    cost: { req: 50, power: 15, upkeep: 20, note: L("Remboursement de moitié. Entretien très haut : 15 à 25 R.", "Half refunded. Very high upkeep: 15 to 25 R.") }, weapons: [w("Explosion à l’impact", "melee", "0 de pénétration", "0 penetration")],
    strong: [L("Les cibles légères et les Warriors Necrons (saturation)", "Light targets and Necron Warriors (target saturation)"), L("« Spam contre AdMech »", "“Spam against AdMech”")], weak: [L("Fragiles avant l’impact", "Fragile before impact"), L("Ne tuent qu’un Intercessor par squad", "Kill only one Intercessor per squad")],
    opinions: [o(BI, "beta", "C : « à tester davantage » ; ne pas les garder sans raison. Gratuits à Waaagh! maximum même avec un revenu négatif.", "C: “needs more testing”; do not keep them for no reason. Free at maximum Waaagh! even with negative income.")],
    unc: ["cost"], aka: ["Suicide boys"],
  }),
  unit(F, {
    id: "wurrboy", name: "Wurrboy", tier: "S", role: "ranged", label: L("Psyker", "Psyker"), building: "boyz-fort",
    cost: { req: 200 }, weapons: [w("Biting Jaws", "ranged", "Forte pénétration", "High penetration"), w("Boule d’énergie", "ranged", "Bon contre les SM", "Good against SM")],
    strong: [L("Les Space Marines : trois Intercessors en deux tirs", "Space Marines: three Intercessors in two shots")], weak: [L("Fragile : à protéger avec des Gretchins", "Fragile: protect with Gretchin")],
    opinions: [o(BI, "beta", "S : très sous-utilisé, à égalité avec les Beast Snagga.", "S: heavily underused, level with Beast Snagga.")],
    aka: ["Weirdboy"],
  }),
  unit(F, {
    id: "deff-dread", name: "Deff Dread", tier: "D", role: "armor", label: L("Marcheur de mêlée", "Melee walker"), building: "scrapyard",
    weapons: [w("Kill saw", "melee", "Mêlée", "Melee"), w("Méga-blasters", "ranged", "Inutiles en bêta", "Useless in the beta")],
    strong: [], weak: [L("Peut-être bugguée", "Possibly bugged")], unc: ["hp"],
    opinions: [o(BI, "beta", "D : la pire unité Ork, un piège à débutants ; à revoir après correctif.", "D: the worst Ork unit, a beginner trap; recheck after a fix.")],
    aka: ["Death Dread"],
  }),
  unit(F, {
    id: "deff-koptas", name: "Deff Koptas", tier: "B", role: "harass", label: L("Unité volante de harcèlement", "Flying harassers"), building: "scrapyard",
    weapons: [w("Tir en mouvement", "ranged", "Bon contre les véhicules, passent sur le terrain", "Good against vehicles, cross terrain")],
    strong: [L("Les véhicules", "Vehicles")], weak: ["ironstrider-ballistarius"],
    opinions: [o(BI, "beta", "B : mobilité et tir en mouvement ; ils se font détruire par les Ironstriders si on est mal placé.", "B: mobility and fire on the move; they get destroyed by Ironstriders if badly placed.")],
    aka: ["Deffkoptas"],
  }),
  unit(F, {
    id: "gun-wagon", name: "Gun Wagon", tier: "S", role: "armor", label: L("Véhicule de tir", "Gun vehicle"), building: "scrapyard",
    hp: "~6 500 avant armure", unc: ["hp"], cost: { upkeep: 48, note: L("Entretien d’environ 48 R/min, la moitié des alternatives.", "About 48 R/min upkeep, half of the alternatives.") },
    weapons: [w("Armes multiples", "ranged", "Anti-infanterie ou anti-véhicule, burst et dégâts continus", "Anti-infantry or anti-vehicle, burst and sustained damage")],
    strong: [L("Gros DPS continu", "Big sustained DPS")], weak: [L("Se répare un peu, un Mek Boy l’achève de remettre sur pied", "Repairs itself a little, a Mek Boy finishes the job")],
    opinions: [o(BI, "beta", "S : juste sous les Squig Hogs ; accompagné d’un Mek Boy qui le répare, il est quasi invincible.", "S: just below Squig Hogs; with a Mek Boy repairing it, nearly invincible."), o("SC2 pro", "beta", "Meilleure unité qu’il ait testée.", "Best unit he tried.")],
    aka: ["War Wagon", "Battlewagon"],
  }),
  unit(F, {
    id: "gorkanaut", name: "Gorkanaut", tier: "A", role: "ultimate", label: L("Unité ultime", "Ultimate unit"), building: "scrapyard",
    cost: { req: 1000, power: 120 }, weapons: [w("Charge", "melee", "Écrase tout, mais blesse aussi le Gorkanaut", "Crushes everything, but also hurts the Gorkanaut")],
    strong: [L("Un timing push avec une armée d’élite déjà montée", "A timing push with an elite army already built")], weak: [L("Énorme et lent", "Huge and slow")],
    opinions: [o(BI, "beta", "A : seulement pour un timing push ; se construit sur le terrain comme un bâtiment. Garder 1 à 2 Mek Boys pour le réparer.", "A: only for a timing push; built on the field like a building. Keep 1 to 2 Mek Boys to repair it.")],
  }),
];

export const ORK_COMMANDERS: Commander[] = [
  commander(F, {
    id: "war-boss", name: "War Boss", label: L("Commandant à distance", "Ranged commander"), hp: "3 800 (le plus de tous les commandants)",
    weapons: [w("Armes à distance", "ranged", "Meilleur à distance", "Best at range")],
    gear: [L("« I am out of here » : téléportation vers une structure aléatoire", "“I am out of here”: teleports to a random structure"), L("Améliore ses PV et ceux de l’unité rattachée", "Improves his HP and the attached unit’s")],
    stratagem: L("Selon l’équipement (Gorgutz en campagne)", "Depends on the gear (Gorgutz in the campaign)"), strong: [], weak: [L("Lent", "Slow")],
    opinions: [o("Revue de toutes les unités", "beta", "Le plus de PV de tous les commandants.", "The most HP of any commander."), o(BI, "beta", "Les Orks dépendent du War Boss et d’un bon timing.", "Orks depend on the War Boss and a good timing.")],
  }),
  commander(F, {
    id: "beast-boss", name: "Beast Boss", label: L("Commandant de mêlée et de soutien", "Melee and support commander"),
    weapons: [w("Mêlée", "melee", "Renversement et zone, anti-infanterie", "Knockdown and area, anti-infantry")],
    gear: [L("Capacité unique : dégâts alliés et Waaagh!", "Unique ability: allied damage and Waaagh!"), L("Invoque des Bomb Squigs", "Summons Bomb Squigs")],
    stratagem: L("Invoque des Beast Snagga Boys", "Summons Beast Snagga Boys"), strong: ["beast-snagga-boyz"], weak: [],
    opinions: [o("Revue de toutes les unités", "beta", "Guz Cutter en campagne : mêlée, soutien, anti-infanterie.", "Guz Cutter in the campaign: melee, support, anti-infantry.")],
    aka: ["Guzcutta"],
  }),
  commander(F, {
    id: "squiggosaur-beast-boss", name: "Squiggosaur Beast Boss", label: L("Beast Boss monté", "Mounted Beast Boss"),
    weapons: [w("Mêlée", "melee", "Mieux contre les véhicules", "Better against vehicles")],
    gear: [L("Mobile ; se soigne en mangeant un ennemi", "Mobile; heals by eating an enemy")],
    stratagem: L("Invoque des Squig Hog Boys", "Summons Squig Hog Boys"), strong: ["squig-hog-riders"], weak: [],
    opinions: [o("Revue de toutes les unités", "beta", "Même base que le Beast Boss, plus mobile.", "Same base as the Beast Boss, more mobile.")],
  }),
];

export const ORK_BUILDINGS: Building[] = [
  building(F, {
    id: "mega-boss-bunker", name: "Mega Boss Bunker", bk: "hq", label: L("QG", "HQ"),
    produces: ["shoota-boyz", "slugga-boyz", "gretchin", "war-boss", "beast-boss", "squiggosaur-beast-boss"], researches: [],
    opinions: [o("Dawn of War Central", "beta", "Introduire tôt des Slugga Boyz contre SM ou Mechanicus ; plusieurs Gretchin donnent plusieurs bannières sans immobiliser le squad de départ.", "Bring Slugga Boyz in early against SM or Mechanicus; several Gretchin give several banners without tying up the starting squad.")],
  }),
  building(F, {
    id: "boyz-fort", name: "Boyz Fort", bk: "production", label: L("Infanterie et recherches", "Infantry and research"),
    produces: ["shoota-boyz", "slugga-boyz", "storm-boyz", "flash-gitz", "meganobz", "wurrboy"],
    researches: [L("Deadard : armure des Slugga et Stormboyz", "Deadard: armor for Slugga and Stormboyz"), L("More Dakka : dégâts des Shoota Boyz et Flash Gitz", "More Dakka: Shoota Boyz and Flash Gitz damage")],
    opinions: [o("Dawn of War Central", "beta", "Les recherches sont gratuites : viser le Boyz Fort et la Beast Snagga Hut à terme.", "Researches are free: aim for both the Boyz Fort and the Beast Snagga Hut eventually.")],
  }),
  building(F, {
    id: "beast-snagga-hut", name: "Beast Snagga Hut", bk: "production", label: L("Beast Snagga et armure", "Beast Snagga and armor"),
    produces: ["beast-snagga-boyz"], researches: [L("Recherche d’armure (« Ardar », nom approximatif) pour toute l’infanterie", "Armor research (“Ardar”, approximate name) for all infantry")],
    opinions: [o("Dawn of War Central", "beta", "En construire au moins un, tôt ou tard. Une source y place aussi les Squig Hogs et la Bomb Squig Horde ; les autres parlent d’enclos séparés.", "Build at least one, early or late. One source also places Squig Hogs and the Bomb Squig Horde here; others describe separate pens.")], unc: ["cost"],
  }),
  building(F, {
    id: "squig-hog-pen", name: "Squig Hog Pen", bk: "production", label: L("Enclos à Squig Hogs", "Squig Hog pen"),
    produces: ["squig-hog-riders"], researches: [],
    opinions: [o("Pig build", "beta", "Posé près d’un point : trois squads de Squig Hogs avant le commandant.", "Placed near a point: three Squig Hog squads before the commander.")],
  }),
  building(F, {
    id: "scrapyard", name: "Scrapyard", bk: "production", label: L("Véhicules", "Vehicles"),
    produces: ["gun-wagon", "gorkanaut", "deff-dread", "deff-koptas"], researches: [],
    opinions: [o("KING Art", "beta", "Les véhicules et Deffkoptas viennent du Scrap Heap ; au Waaagh! maximum tout l’arsenal est débloqué (Gorkanaut).", "Vehicles and Deffkoptas come from the Scrap Heap; at maximum Waaagh! the whole arsenal is unlocked (Gorkanaut).")],
  }),
  building(F, {
    id: "waaagh-banner", name: "Waaagh! Banner", bk: "economy", label: L("Bannière de Waaagh!", "Waaagh! banner"), tier: "A",
    cost: { req: 51, note: L("Environ 51 R avec la recherche.", "About 51 R with the research.") },
    produces: [], researches: [L("Fait monter le Waaagh! : débloque Stormboyz et Meganobz, puis rend Sluggas et Shootas gratuits au maximum", "Raises Waaagh!: unlocks Stormboyz and Meganobz, then makes Sluggas and Shootas free at max")],
    opinions: [o(BI, "beta", "A : polyvalent (barrage de Sluggers, mur, tar-pit) mais fragile.", "A: versatile (Slugger barrage, wall, tar pit) but fragile.")],
  }),
  building(F, {
    id: "listenin-shack", name: "Listenin’ Shack", bk: "economy", label: L("Amélioration de point de Réquisition", "Requisition point upgrade"),
    cost: { req: 300, note: L("Niveau 3 : environ 300 R (150 R chez le Mechanicus).", "Tier 3: about 300 R (150 R for the Mechanicus).") }, unc: ["cost"],
    produces: [], researches: [L("Niveau 1 : deux grands tireurs. Niveau 2 : lanceur de roquettes", "Tier 1: two big shooters. Tier 2: rocket launcher")],
    opinions: [o(BI, "beta", "Niveau 1 : le meilleur de toutes les factions, rentabilisé en 1 min 40. Règle : tier 1 agressif, tier 2 près de l’armée, tier 3 près de la base.", "Tier 1: the best of any faction, repaid in 1 min 40. Rule: aggressive tier 1, tier 2 near the army, tier 3 near the base.")],
  }),
  building(F, {
    id: "bomb-squig-pen", name: "Bomb Squig Pen", bk: "production", label: L("Enclos à Bomb Squigs", "Bomb Squig pen"), tier: "C",
    cost: { req: 375, note: L("350 à 400 R.", "350 to 400 R.") }, produces: ["bomb-squigs"], researches: [],
    opinions: [o(BI, "beta", "C : peu efficace.", "C: not very effective.")],
  }),
  building(F, {
    id: "mek-boyz-shop", name: "Mek Boyz Shop", bk: "defense", label: L("Atelier à canons", "Gun workshop"), tier: "B",
    cost: { req: 150 }, produces: [], researches: [],
    opinions: [o(BI, "beta", "Bas de B : 150 R, encombrant.", "Low B: 150 R, bulky.")],
  }),
  building(F, {
    id: "mek-gun", name: "Mek Gun", bk: "defense", label: L("Canon de défense", "Defense cannon"), tier: "D",
    cost: { req: 490, note: L("475 à 500 R.", "475 to 500 R.") }, produces: [], researches: [],
    opinions: [o(BI, "beta", "D, juste au-dessus du Deff Dread : un canon qui tire rarement pour 475 à 500 R.", "D, just above the Deff Dread: a rarely-firing cannon for 475 to 500 R.")],
  }),
  building(F, {
    id: "cuvva", name: "Cuvva", bk: "defense", label: L("Couverture", "Cover"),
    cost: { req: 40 }, produces: [], researches: [],
    opinions: [o(BI, "beta", "Milieu de B, non testé : 40 R, sans énergie, pas de couverture à 360° ni de réseau. Les Orks construisent leur propre couvert.", "Mid B, untested: 40 R, no power, no 360° cover or network. Orks build their own cover.")], unc: ["cost"],
    aka: ["Cover"],
  }),
];
