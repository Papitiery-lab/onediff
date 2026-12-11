import { L, building, commander, o, unit, w, type Building, type Commander, type Unit } from "./types";

/** Adeptus Mechanicus. Sources: Blue Inferno (tier list, 66 h of beta), full faction overview, Bidal, SC2 pro, Dawn of War Central, KING Art. NS = Noosphere network strength. */
const F = "adm" as const;
const BI = "Blue Inferno";
const FULL = "Revue complète de la faction";

export const ADM_UNITS: Unit[] = [
  unit(F, {
    id: "cybernetica-datasmith", name: "Cybernetica Datasmith", tier: "A", role: "support", label: L("Bâtisseur et réparateur", "Builder and repairer"), building: "dominus-forgeshrine",
    hp: "500", weapons: [], strong: [L("Attaché à des Kastelan : bascule leurs protocoles Aegis (mobile) et Protector (immobile)", "Attached to Kastelans: switches their Aegis (mobile) and Protector (immobile) protocols")], weak: [L("Fragile ; bug connu : il se glisse dans les groupes de contrôle", "Fragile; known bug: slips into control groups")],
    cost: { note: L("Gratuit et rapide à construire avec Battle Codifier (jusqu’à 2, puis 4, puis 8), entretien à payer.", "Free and fast to build with Battle Codifier (up to 2, then 4, then 8), upkeep to pay.") },
    opinions: [o(BI, "beta", "A : combiné aux Kastelan en mode « combat protocol », il fait leur force.", "A: combined with Kastelans in combat protocol mode, he makes them strong."), o("SC2 pro", "beta", "Datasmiths gratuits attachés aux Castellan Robots : c’est le cœur de son build.", "Free Datasmiths attached to Castellan Robots: the heart of his build.")],
    aka: ["Datasmith"],
  }),
  unit(F, {
    id: "skitarii-vanguard", name: "Skitarii Vanguard", tier: "A", role: "line", label: L("Infanterie légère rapide", "Fast light infantry"), building: "war-cohort-altar",
    cost: { req: 90, note: L("90 R au départ, environ 50 R au niveau 10 de la Noosphère, 31 R au niveau 15.", "90 R at start, about 50 R at Noosphere level 10, 31 R at level 15.") }, squad: "10 (+5, +5 avec les recherches)",
    weapons: [w("Radium carbine", "ranged", "Courte portée ; leurs attaques réduisent l’armure", "Short range; their attacks reduce armor"), w("Plasma Caliver", "ranged", "Anti-blindé (NS 4), jusqu’à 3 par squad", "Anti-armor (NS 4), up to 3 per squad")],
    strong: [L("Flanc de 6 non améliorés : un bluff qui peut faire abandonner l’adversaire", "A flank of 6 un-upgraded squads: a bluff that can make the opponent give up")], weak: [L("Nourrissent l’armure de mépris SM quand on les spamme", "Feed SM Armor of Contempt when spammed"), L("Perdent l’attrition face aux Warriors Necrons", "Lose the attrition war against Necron Warriors")],
    opinions: [o(BI, "beta", "A (flex S, dégâts B, rentabilité S) : ne pas les spammer, 3 à 6 en groupe amélioré.", "A (flex S, damage B, value S): do not spam, 3 to 6 as an upgraded group."), o("Dawn of War Central", "beta", "Ouverture AdMech : 2 Vanguards + Datasmith, deux War Cohort Altars puis 5 Vanguards.", "AdMech opening: 2 Vanguards + Datasmith, two War Cohort Altars then 5 Vanguards.")],
    aka: ["Vanguard"],
  }),
  unit(F, {
    id: "skitarii-rangers", name: "Skitarii Rangers", tier: "B", role: "ranged", label: L("Tireurs longue portée", "Long-range shooters"), building: "war-cohort-altar",
    weapons: [w("Galvanic Rifle", "ranged", "Longue portée, peu de dégâts", "Long range, low damage"), w("Transuranic Arquebus", "ranged", "NS 4 : anti-véhicule et portée", "NS 4: anti-vehicle and range")],
    strong: [L("Défendre un flanc depuis un Emanatus Field Generator", "Defending a flank from an Emanatus Field Generator")], weak: [L("Lents, peu mobiles, peu de dégâts", "Slow, low mobility, low damage")],
    opinions: [o(BI, "beta", "B : excellents dans un Emanatus Field Generator, un bunker bon marché.", "B: excellent in an Emanatus Field Generator, a cheap bunker."), o("Partie classée SM vs Mechanicus", "beta", "Les Rangers font peu de dégâts.", "Rangers deal little damage.")],
    aka: ["Rangers"],
  }),
  unit(F, {
    id: "rust-stalkers", name: "Sicarian Rust Stalkers", tier: "A", role: "melee", label: L("Mêlée furtive", "Stealth melee"), building: "war-cohort-altar",
    squad: "+2 puis +3 membres avec les recherches", weapons: [w("Lames sicariennes", "melee", "Seule mêlée de la faction ; invisibles de loin jusqu’à l’attaque ou la capture", "The faction’s only melee; invisible from afar until they attack or capture")],
    strong: [L("Les unités isolées et légères", "Isolated and light units"), L("Protègent les tireurs", "Protect the shooters")], weak: ["meganobz", "bladeguard-veterans", "gladiator-reaper", L("Les murs Necrons", "Necron walls"), L("Déclinent en fin de partie", "Fade in late game")],
    opinions: [o(BI, "beta", "A en début et milieu de partie (flex A, dégâts B, rentabilité A).", "A in early and mid game (flex A, damage B, value A)."), o("SC2 pro", "beta", "Même ouverture dans ses deux parties : Rust Stalkers, montée de Noosphère, Castellans.", "Same opening in both his games: Rust Stalkers, Noosphere rise, Castellans.")],
    aka: ["Ruststalkers", "Rust Stalkers"],
  }),
  unit(F, {
    id: "ironstrider-ballistarius", name: "Ironstrider Ballistarius", tier: "B", role: "armor", label: L("Éclaireur marcheur", "Walking scout"), building: "war-cohort-altar",
    cost: { req: 230, note: L("200 à 260 R, jusqu’à −60 % avec la Noosphère.", "200 to 260 R, up to −60 % with the Noosphere.") }, unc: ["cost"],
    weapons: [w("Twin Cognis Autocannon", "ranged", "Anti-infanterie", "Anti-infantry"), w("Twin Cognis Lascannon", "ranged", "Anti-véhicule", "Anti-vehicle")],
    strong: ["deff-koptas", L("Sniper des postes d’écoute", "Sniping listening posts")], weak: ["gun-wagon"],
    opinions: [o(BI, "beta", "Haut de B, presque A, « sous-estimé » : 3 à 5 suffisent.", "High B, nearly A, “underrated”: 3 to 5 are enough.")],
    aka: ["Ironstrider"],
  }),
  unit(F, {
    id: "kataphron-breachers", name: "Kataphron Breachers", tier: "C", role: "melee", label: L("Infanterie lourde anti-armure", "Heavy anti-armor infantry"), building: "omnissian-cult",
    squad: "6 (+1 puis +2)", weapons: [w("Torsion Cannon", "ranged", "Longue portée, seulement 3 modèles par squad", "Long range, only 3 models per squad"), w("Hydraulic Claw", "melee", "Mêlée", "Melee")],
    strong: [L("Boucher un passage", "Plugging a passage"), L("Tiennent en mêlée", "Hold in melee")], weak: [L("Profil flou et chers", "Unclear profile and costly")],
    opinions: [o(BI, "beta", "C, « piège » : les laisser mourir sans auto-renfort pour reconstruire une armée adaptée.", "C, “trap”: let them die without auto-reinforce to rebuild a suited army."), o("Bidal", "beta", "Les juge très efficaces : avis partagés.", "Rates them very efficient: opinions differ.")],
  }),
  unit(F, {
    id: "kataphron-destroyers", name: "Kataphron Destroyers", tier: "A", role: "ranged", label: L("Infanterie lourde à distance", "Heavy ranged infantry"), building: "omnissian-cult",
    cost: { req: 50, note: L("Environ 50 R (haut réseau).", "About 50 R (high network).") }, unc: ["cost"], squad: "6 (+1 puis +2)",
    weapons: [w("Cognis Flamer", "ranged", "Ignore couvert et garnisons", "Ignores cover and garrisons"), w("Plasma Culverin", "ranged", "Anti-lourd et véhicule", "Anti-heavy and vehicle")],
    strong: [L("Une seule amélioration donne Plasma Caliber aux 6", "A single upgrade gives Plasma Caliber to all 6")], weak: [L("Plus fragiles et lents que les Breachers", "More fragile and slow than Breachers")],
    opinions: [o(BI, "beta", "Bas de A (flex C, dégâts A) : une boule de Destroyers vaut mieux qu’une boule de Breachers.", "Low A (flex C, damage A): a ball of Destroyers beats a ball of Breachers.")],
  }),
  unit(F, {
    id: "electro-priests", name: "Corpuscarii Electro-Priests", tier: "A", role: "melee", label: L("Zone électrique", "Electric area"), building: "omnissian-cult",
    squad: "+2 puis +3 membres", weapons: [w("Éclairs", "melee", "Dégâts de zone, réduisent l’armure", "Area damage, reduce armor")],
    strong: [L("Quatre squads améliorés traversent un mur de Warriors Necrons", "Four upgraded squads cut through a wall of Necron Warriors")], weak: [L("Courte portée, lents, flexibilité D", "Short range, slow, flexibility D")],
    opinions: [o(BI, "beta", "Haut de A, « ne pas les sous-estimer » : 15 % d’invulnérable ; ils arrivent derrière la ligne.", "High A, “do not underestimate them”: 15 % invulnerable; they come in behind the line.")],
    aka: ["Electro-Priests", "Corpuscarii"],
  }),
  unit(F, {
    id: "kastelan-robots", name: "Kastelan Robots", tier: "S", role: "armor", label: L("Robots d’élite", "Elite robots"), building: "omnissian-cult",
    squad: "4 (+1, +1 avec Maniple Expansion)", weapons: [w("Incendine Combustor", "ranged", "Zone anti-infanterie", "Area anti-infantry"), w("Heavy Phosphor Blaster", "ranged", "Anti-véhicule et portée", "Anti-vehicle and range")],
    strong: [L("Mode Protector immobile : dégâts et portée énormes avec un Datasmith", "Immobile Protector mode: huge damage and range with a Datasmith")], weak: [L("Jamais en mêlée", "Never in melee"), L("Coûtent surtout en APM et préparation", "Cost mostly in APM and preparation")],
    opinions: [o(BI, "beta", "S / S / S avec Datasmith et amélioration en mode statique ; ils continuent de tirer en mêlée comme un véhicule.", "S / S / S with Datasmith and upgrade in static mode; they keep firing in melee like a vehicle."), o("Bidal", "beta", "Mode siège avant l’engagement, ne plus bouger.", "Siege mode before the fight, do not move again.")],
    aka: ["Castellan Robots", "Kastelan Robot Maniple"],
  }),
  unit(F, {
    id: "onager-dunecrawler", name: "Onager Dunecrawler", tier: "B", role: "armor", label: L("Marcheur lourd polyvalent", "Versatile heavy walker"), building: "war-cohort-armoury",
    cost: { req: 215, note: L("180 à 250 R.", "180 to 250 R.") }, unc: ["cost"], weapons: [w("Eradication Beamer", "ranged", "Anti-infanterie", "Anti-infantry"), w("Neutron Laser", "ranged", "Anti-véhicule", "Anti-vehicle"), w("Daedalus Missile Launcher", "ranged", "Zone longue portée", "Long-range area")],
    strong: [L("Tourelle rapide : bouge et tire bien", "Fast turret: moves and fires well")], weak: ["squig-hog-riders", L("Pas de mêlée", "No melee")],
    opinions: [o(BI, "beta", "Milieu de B : polyvalent, vulnérable aux Squig Hogs.", "Mid B: versatile, vulnerable to Squig Hogs.")],
    aka: ["Onager"],
  }),
  unit(F, {
    id: "scorpius-disintegrator", name: "Scorpius Disintegrator", tier: "S", role: "armor", label: L("Char d’artillerie", "Artillery tank"), building: "war-cohort-armoury",
    hp: "~4 000 à 4 500", armor: "9 (pénétration 8)", unc: ["hp"],
    weapons: [w("Ferromite Cannon", "ranged", "Anti-véhicule par défaut", "Anti-vehicle by default"), w("Belleros Energy Cannon", "ranged", "Zone anti-infanterie", "Area anti-infantry"), w("Disruptor Missile Salvo", "ranged", "Capacité", "Ability")],
    strong: [L("Meilleur anti-véhicule et anti-bâtiment du jeu", "Best anti-vehicle and anti-building in the game"), L("Difficile à gérer pour les SM", "Hard for SM to deal with")], weak: [L("Ne tire pas par-dessus les reliefs que les Deffkoptas ne survolent pas", "Cannot fire over terrain that Deffkoptas do not cross")],
    opinions: [o(BI, "beta", "S (flex B, dégâts S, rentabilité S) : le seul vrai char de bataille ; 1 ou 2 au maximum.", "S (flex B, damage S, value S): the only real battle tank; 1 or 2 at most."), o("Partie classée SM vs Mechanicus", "beta", "Très difficile à gérer pour les SM en fin de partie.", "Very hard for SM to handle in the late game.")],
  }),
  unit(F, {
    id: "knight-castellan", name: "Knight Castellan", tier: "B", role: "ultimate", label: L("Le plus gros char", "The biggest tank"), building: "drop-keep",
    cost: { req: 1000, note: L("Gratuit en points de commandement via Cogbound Alliance, sinon environ 1 000 R (bâtiment sans remise).", "Free in command points via Cogbound Alliance, otherwise about 1,000 R (building, no discount).") },
    weapons: [w("Supercharged Plasma Decimator", "ranged", "Zone", "Area"), w("Shield Breaker Missiles", "ranged", "Roquettes", "Missiles")],
    strong: [L("Énormes dégâts à distance", "Huge ranged damage")], weak: [L("Très lent, flexibilité D", "Very slow, flexibility D")],
    opinions: [o(BI, "beta", "Deuxième de B : il le juge moins utile que le bombardement orbital ou deux Scorpius ; jamais vu en 20 h de PvP.", "Second of B: he rates it below orbital bombardment or two Scorpius; never seen in 20 h of PvP.")],
    aka: ["Imperial Knight"],
  }),
];

export const ADM_COMMANDERS: Commander[] = [
  commander(F, {
    id: "skitarii-marshal", name: "Skitarii Marshal", label: L("Chef de première ligne et soutien", "Frontline leader and support"),
    weapons: [w("Radium Serpenti / Control Stave", "ranged", "Toutes portées, mauvais contre le blindage", "All ranges, poor against armor"), w("Taser Goad + Phosphor Blast Pistol", "melee", "Anti-infanterie", "Anti-infantry"), w("Arc Rifle", "ranged", "Cadence élevée", "High rate"), w("Plasma Caliver", "ranged", "Anti-blindé", "Anti-armor")],
    gear: [L("Control Edict : +armure, cadence et pénétration d’une unité", "Control Edict: +armor, rate and penetration for a unit"), L("Multitasking Cortex : plus de charges", "Multitasking Cortex: more charges"), L("Directed Binaric Entanglement : +pénétration", "Directed Binaric Entanglement: +penetration"), L("Battlefield Processing Cortex : +XP, −dégâts de l’unité attachée", "Battlefield Processing Cortex: +XP, −damage for the attached unit"), L("Cantic Thrnet : aura de dégâts et de réduction de dégâts", "Cantic Thrnet: damage and damage-reduction aura"), L("Hardened Commander : +2 membres", "Hardened Commander: +2 models")],
    stratagem: L("Rapid Fortification Assembly : Weapons Platform + Breachers", "Rapid Fortification Assembly: Weapons Platform + Breachers"),
    strong: [], weak: [L("Rendu moins increvable par le patch 1.0.5", "Made less durable by patch 1.0.5")],
    opinions: [o(FULL, "beta", "Leader de première ligne avec gardes du corps : il soutient plus qu’il ne frappe.", "A frontline leader with bodyguards: he supports more than he strikes."), o("Patch 1.0.5", "1.0.5", "Moins increvable depuis le 04/12.", "Less durable since 4 December.")],
    aka: ["Secutor Marshal", "Skitarii Marshall"],
  }),
  commander(F, {
    id: "techno-archeologist", name: "Techno-Archeologist", label: L("Explorateur adaptable", "Adaptable explorer"), invuln: "20 %",
    weapons: [w("Eradication Pistol", "ranged", "Arme par défaut", "Default weapon"), w("Mechadendrites", "melee", "Mêlée", "Melee"), w("Plasma Caliver", "ranged", "Anti-blindé", "Anti-armor"), w("Phosphor Blaster", "ranged", "Zone anti-infanterie", "Area anti-infantry")],
    gear: [L("Infoslave Skull : servo-crâne qui lève le brouillard et détecte les invisibles", "Infoslave Skull: servo-skull that lifts the fog and detects invisibles"), L("Master of Machines : soigne véhicule ou structure", "Master of Machines: heals a vehicle or structure"), L("Overloaded Safeguards : plus de dégâts infligés et reçus", "Overloaded Safeguards: more damage dealt and taken"), L("Voltaic Shock : zone, étourdit les véhicules", "Voltaic Shock: area, stuns vehicles"), L("Servo-Arc Claw, Cognis Flamer, Self-Repair Mechanisms", "Servo-Arc Claw, Cognis Flamer, Self-Repair Mechanisms")],
    stratagem: L("Litany of the Electromancer : réduit les dégâts reçus des alliés et blesse les ennemis au contact", "Litany of the Electromancer: reduces damage taken by allies and hurts enemies in contact"),
    strong: [], weak: [L("Litany of the Electromancer réduit par le patch 1.0.5", "Litany of the Electromancer nerfed by patch 1.0.5")],
    opinions: [o(FULL, "beta", "Explorateur adaptable : de nombreuses armes et un servo-crâne de vision.", "Adaptable explorer: many weapons and a vision servo-skull."), o("Patch 1.0.5", "1.0.5", "Stratagème Litany réduit le 04/12.", "Litany stratagem reduced on 4 December.")],
    aka: ["Technoarcheologist", "Technoarchéologue"],
  }),
];

export const ADM_BUILDINGS: Building[] = [
  building(F, {
    id: "dominus-forgeshrine", name: "Dominus Forgeshrine", bk: "hq", label: L("QG, démarre la Noosphère", "HQ, starts the Noosphere"),
    produces: ["cybernetica-datasmith", "skitarii-marshal", "techno-archeologist"],
    researches: [L("Battle Codifier I/II/III : Datasmiths gratuits (≤2, ≤4 à NS 2, ≤8 à NS 4)", "Battle Codifier I/II/III: free Datasmiths (≤2, ≤4 at NS 2, ≤8 at NS 4)"), L("Scriptural Prognosis : +75 % de vision", "Scriptural Prognosis: +75 % vision"), L("Optimized Fabrication (NS 2) : Cogitator Relay −50 %, plates-formes −25 %", "Optimized Fabrication (NS 2): Cogitator Relay −50 %, platforms −25 %"), L("Auto-Sermon of Deployment (NS 4) : −20 % du coût de toutes les unités", "Auto-Sermon of Deployment (NS 4): −20 % cost for all units"), L("Repair Protocols (NS 6) : régénération des bâtiments", "Repair Protocols (NS 6): building regeneration")],
    opinions: [o(BI, "beta", "La force du réseau baisse le coût de tout ce qui y est connecté et augmente les dégâts (≈ +15 % vers le niveau 6-7, jusqu’au niveau 15). Les bâtiments ne remboursent rien en mourant.", "Network strength lowers the cost of everything connected and raises damage (≈ +15 % around level 6-7, up to level 15). Buildings refund nothing when they die.")],
  }),
  building(F, {
    id: "war-cohort-altar", name: "War Cohort Altar", bk: "production", label: L("Infanterie Skitarii et Sicarians", "Skitarii and Sicarian infantry"), requires: L("Aucun niveau de Noosphère", "No Noosphere level"), cost: { req: 85 },
    produces: ["skitarii-rangers", "skitarii-vanguard", "rust-stalkers", "ironstrider-ballistarius"],
    researches: [L("Inloaded Lethality : +10 % de dégâts (Altar et Armoury)", "Inloaded Lethality: +10 % damage (Altar and Armoury)"), L("Battle Maniple Mobilization (NS 2), puis Greater (NS 4)", "Battle Maniple Mobilization (NS 2), then Greater (NS 4)"), L("Sicarian Cohort Expansion (NS 4), Greater (NS 6)", "Sicarian Cohort Expansion (NS 4), Greater (NS 6)"), L("Bulwark Imperative (NS 4) : +25 % de dégâts en couvert ou garnison", "Bulwark Imperative (NS 4): +25 % damage in cover or garrison"), L("Hardened Machine Spirit (NS 6) : +30 % de PV des Ironstriders", "Hardened Machine Spirit (NS 6): +30 % Ironstrider HP")],
    opinions: [o("Dawn of War Central", "beta", "Ouverture : le Datasmith construit 2 Altars (85 R chacun), puis 5 Vanguards.", "Opening: the Datasmith builds 2 Altars (85 R each), then 5 Vanguards.")],
  }),
  building(F, {
    id: "omnissian-cult", name: "Omnissian Cult", bk: "production", label: L("Infanterie lourde et robots", "Heavy infantry and robots"), requires: L("Aucun NS ; plusieurs unités ont un NS", "No NS; several units have an NS"),
    produces: ["kataphron-breachers", "kataphron-destroyers", "electro-priests", "kastelan-robots", "cybernetica-datasmith"],
    researches: [L("Canticles of Battle (NS 2) : +10 % de dégâts", "Canticles of Battle (NS 2): +10 % damage"), L("Battle Servitor Production (NS 2), puis Greater (NS 4) pour les Kataphron", "Battle Servitor Production (NS 2), then Greater (NS 4) for Kataphron"), L("Enhanced Bionics (NS 4) : nouvelles unités à vétérance supérieure", "Enhanced Bionics (NS 4): new units at higher veterancy"), L("Maniple Expansion (NS 6) et Greater : +1 Kastelan chacun", "Maniple Expansion (NS 6) and Greater: +1 Kastelan each")],
    opinions: [o(FULL, "beta", "Electro-Priests à NS 4, Kastelan à NS 5.", "Electro-Priests at NS 4, Kastelans at NS 5.")],
  }),
  building(F, {
    id: "war-cohort-armoury", name: "War Cohort Armoury", bk: "production", label: L("Véhicules", "Vehicles"), requires: L("NS 5", "NS 5"),
    produces: ["onager-dunecrawler", "scorpius-disintegrator"],
    researches: [L("Auto-Savant Spirits (NS 6) : régénération hors combat", "Auto-Savant Spirits (NS 6): out-of-combat regeneration"), L("Auto-Divinatory Targeting (NS 6) : +15 % de dégâts Onager et Scorpius", "Auto-Divinatory Targeting (NS 6): +15 % Onager and Scorpius damage")],
    opinions: [o(FULL, "beta", "Scorpius Disintegrator à NS 7 ; tous les véhicules AdMech se réparent hors combat.", "Scorpius Disintegrator at NS 7; all AdMech vehicles repair out of combat.")],
  }),
  building(F, {
    id: "sensorium", name: "Sensorium", bk: "economy", label: L("Amélioration de point de Réquisition", "Requisition point upgrade"),
    produces: [], researches: [L("Niveau 1 : empêche la capture tant qu’il n’est pas détruit, + Requisition et + Noosphère", "Level 1: blocks capture until destroyed, + Requisition and + Noosphere"), L("Niveau 2 : + Requisition, mitrailleuse lourde montée", "Level 2: + Requisition, mounted heavy stubber"), L("Niveau 3 : armes améliorées, + Requisition et + Noosphère", "Level 3: improved weapons, + Requisition and + Noosphere")],
    opinions: [o(BI, "beta", "Niveau 1 : D (le plus cher, brûlé des deux bouts) ; niveau 2 : haut C / bas B ; niveau 3 : A (moitié du prix d’un Listening Shack Ork). Améliorer d’abord ses deux premiers points au niveau 3.", "Level 1: D (the costliest, burned at both ends); level 2: high C / low B; level 3: A (half the price of an Ork Listening Shack). Upgrade your first two points to level 3 first.")],
  }),
  building(F, {
    id: "thermic-plasma-regulator", name: "Thermic Plasma Regulator", bk: "economy", label: L("Générateur sur nœud d’énergie", "Generator on a power node"),
    produces: [], researches: [L("Jusqu’à 3 par point de Power, chacun augmente la génération", "Up to 3 per Power point, each raises generation")],
    opinions: [o(FULL, "beta", "L’économie de Power de la faction.", "The faction’s Power economy.")],
  }),
  building(F, {
    id: "cogitator-relay", name: "Cogitator Relay", bk: "economy", label: L("Relais de Noosphère", "Noosphere relay"),
    cost: { req: 50, note: L("50 R, −50 % avec Optimized Fabrication.", "50 R, −50 % with Optimized Fabrication.") }, produces: [], researches: [],
    opinions: [o(FULL, "beta", "Fragile, indispensable pour étendre la Noosphère : les raids sur les relais sont la faiblesse de la faction.", "Fragile, essential to extend the Noosphere: raids on relays are the faction’s weakness.")],
  }),
  building(F, {
    id: "cognis-weapons-platform", name: "Cognis Weapons Platform", bk: "defense", label: L("Tourelle", "Turret"), tier: "C",
    cost: { req: 200, note: L("Environ 200 R + Power.", "About 200 R + Power.") }, unc: ["cost"], produces: [], researches: [],
    opinions: [o(BI, "beta", "Bas de C : petite empreinte, 3 armes, mieux que la Tarantula Turret mais chère ; à placer près d’un coin avec un Emanatus Field Generator.", "Low C: small footprint, 3 weapons, better than the Tarantula Turret but costly; place near a corner with an Emanatus Field Generator."), o(FULL, "beta", "Armes au choix : Heavy Stubbers, Plasma Culverin, Flamer ou Lascannon.", "Weapons of choice: Heavy Stubbers, Plasma Culverin, Flamer or Lascannon.")],
    aka: ["Cognis Platform"],
  }),
  building(F, {
    id: "emanatus-field-generator", name: "Emanatus Field Generator", bk: "defense", label: L("Bunker bon marché", "Cheap bunker"), tier: "S",
    cost: { req: 45, power: 10 }, produces: [], researches: [],
    opinions: [o(BI, "beta", "S : absorbe environ 65 % des dégâts, les occupants 10 à 15 %, et donne 2 points de Noosphère : très rentable.", "S: absorbs about 65 % of damage, occupants 10 to 15 %, and gives 2 Noosphere points: very cost-efficient.")],
  }),
  building(F, {
    id: "void-shield-generator", name: "Void Shield Generator", bk: "defense", label: L("Bulle de bouclier", "Shield bubble"), tier: "A", requires: L("NS 9", "NS 9"),
    produces: [], researches: [],
    opinions: [o(BI, "beta", "Haut de A, « meilleure défense du jeu » : bulle qui bloque les projectiles ; à 0 elle s’éteint et ne se rallume qu’à environ 20 %. Combattre au bord, pas dedans.", "High A, “best defense in the game”: a bubble that blocks projectiles; at 0 it shuts off and only relights at about 20 %. Fight at the edge, not inside.")],
  }),
  building(F, {
    id: "drop-keep", name: "Drop Keep", bk: "defense", label: L("Déploie un Knight Castellan", "Deploys a Knight Castellan"), requires: L("NS 9", "NS 9"),
    produces: ["knight-castellan"], researches: [],
    opinions: [o(FULL, "beta", "Dépose un Knight Castellan n’importe où en vision, avec des dégâts de zone à l’atterrissage (stratagème Cogbound Alliance).", "Drops a Knight Castellan anywhere in vision, with area damage on landing (Cogbound Alliance stratagem).")],
  }),
];
