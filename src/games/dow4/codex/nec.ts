import { L, building, commander, o, unit, w, type Building, type Commander, type Unit } from "./types";

/** Necrons. Sources: Dawn of War Central (full faction overview), Tavu, Blue Inferno, Haya, a top-3 player (patch 1.0 build), Bidal. */
const F = "nec" as const;
const BI = "Blue Inferno";
const TAVU = "Tavu";
const TOP3 = "Joueur top 3 mondial";

export const NEC_UNITS: Unit[] = [
  unit(F, {
    id: "scarabs", name: "Canoptek Scarabs", tier: "A", role: "harass", label: L("Harceleurs", "Harassers"), building: "tomb-citadel",
    squad: "2 au début, jusqu’à 6 modèles", cost: { note: L("Très bon marché ; une amélioration de squad en plus à chaque palier de la Citadelle.", "Very cheap; one extra squad upgrade at each Citadel tier.") },
    weapons: [w("Mêlée", "melee", "Collent les tireurs au corps à corps pour les empêcher de tirer et de capturer", "Lock shooters in melee so they cannot fire or capture")],
    strong: [L("Les tireurs ennemis (blocage en mêlée)", "Enemy shooters (melee lock)"), L("La capture de points et le harcèlement", "Point capture and harassment")], weak: [L("Perdent 1 contre 1 face aux squads de base", "Lose 1v1 against basic squads"), L("Ne tuent presque rien", "Barely kill anything")],
    opinions: [
      o(BI, "beta", "A : les meilleurs staples, très rentables, au-dessus des Warriors.", "A: the best staples, very cost-efficient, above Warriors."),
      o(TAVU, "beta", "« Toujours nécessaires » : au début quasi impossibles à finir ; en milieu de partie ils bloquent les tireurs pendant que l’armée focus les cibles clés.", "“Always needed”: nearly impossible to finish early; mid game they lock shooters while the army focuses key targets."),
      o(TOP3, "beta", "Ouverture : 2 squads envoyés prendre des points, 3 au maximum (4 sur grande carte).", "Opening: 2 squads sent to take points, 3 at most (4 on a big map)."),
    ],
    unc: ["cost"], aka: ["Scarabs", "Canoptek Scarab", "Scarabes"],
  }),
  unit(F, {
    id: "necron-warriors", name: "Necron Warriors", tier: "A", role: "line", label: L("Colonne vertébrale lente", "Slow backbone"), building: "tomb-citadel",
    cost: { dominion: 12, upkeep: 1, note: L("12 Dominion au départ, 15 s de production.", "12 Dominion at start, 15 s build time.") }, squad: "10",
    weapons: [w("Gauss Reapers", "ranged", "Tir polyvalent contre infanterie, véhicules et structures ; portée énorme", "All-round fire against infantry, vehicles and structures; huge range")],
    strong: [L("Masse critique : même un Dreadnought souffre contre 4 squads", "Critical mass: even a Dreadnought suffers against 4 squads"), L("Les Orks agressifs", "Aggressive Orks")], weak: [L("Très lents, mauvais en flanc", "Very slow, poor on the flank"), L("Faibles contre les chars", "Weak against tanks")],
    opinions: [
      o(TAVU, "beta", "A : dégâts modérés mais très bon marché ; à empiler jusqu’à la masse critique puis pousser des objectifs. Chaque lord peut payer 5 PC pour téléporter 10 Warriors derrière l’ennemi.", "A: moderate damage but very cheap; stack to critical mass then push objectives. Each lord can pay 5 CP to teleport 10 Warriors behind the enemy."),
      o(BI, "beta", "A : « horde laser » lente ; les Gauss Flayers sont une amélioration importante. Il pense qu’ils déclineront quand les joueurs auront appris.", "A: slow “laser horde”; Gauss Flayers are an important upgrade. He expects them to decline once players learn."),
      o("Haya", "beta", "Un gros blob de Warriors et Immortals téléportés par un Tomb Pylon devant la base ennemie : excellent contre les SM.", "A big blob of Warriors and Immortals teleported by a Tomb Pylon in front of the enemy base: excellent against SM."),
    ],
    aka: ["Warriors"],
  }),
  unit(F, {
    id: "immortals", name: "Immortals", tier: "A", role: "line", label: L("Tir polyvalent plus mobile", "More mobile all-round fire"), building: "tomb-citadel",
    cost: { upkeep: 2, note: L("+50 % de prix initial et 2 d’entretien contre 1 pour les Warriors.", "+50 % initial price and 2 upkeep against 1 for Warriors.") },
    squad: "5", weapons: [w("Tesla Carbines", "ranged", "Mieux contre l’infanterie, moins contre blindés et structures", "Better against infantry, weaker against armor and structures")],
    strong: [L("L’infanterie", "Infantry")], weak: [L("Même défaut de mobilité que les Warriors", "Same mobility flaw as Warriors")],
    opinions: [
      o(BI, "beta", "A+ à S : sous-utilisés, plus mobiles ; l’épine dorsale de la composition.", "A+ to S: underused, more mobile; the backbone of the composition."),
      o(BI, "beta", "Immortals + Deathmarks sans Warriors (jours 4-5 de la bêta) : un blob bien plus létal, cauchemar des SM.", "Immortals + Deathmarks without Warriors (beta days 4-5): a far deadlier blob, a nightmare for SM."),
    ],
  }),
  unit(F, {
    id: "deathmarks", name: "Deathmarks", tier: "A", role: "ranged", label: L("Snipers téléportables", "Teleporting snipers"), building: "tomb-citadel",
    weapons: [w("Fusil de sniper", "ranged", "Portée extrême, anti-infanterie", "Extreme range, anti-infantry"), w("Translocation", "ranged", "Téléportation vers la cible pour éviter la mêlée", "Teleport toward the target to avoid melee")],
    strong: [L("Les élites (Nobs, Cyrus : une dizaine le tue d’un coup)", "Elites (Nobs, Cyrus: about ten one-shot him)"), L("Dépassent la portée des postes d’écoute", "Outrange listening posts")], weak: [L("Lents à se replier sans translocation", "Slow to fall back without translocation")],
    opinions: [
      o(TAVU, "beta", "A selon le matchup (SM et Orks) : pas de temps d’installation contrairement aux Eliminators SM, portée supérieure à tout.", "A depending on the matchup (SM and Orks): no setup time unlike SM Eliminators, range above everything."),
      o(TOP3, "beta", "Ses « snipers » : défendent de grandes zones, mobiles, gros dégâts ; viser 3 squads.", "His “snipers”: defend big areas, mobile, high damage; aim for 3 squads."),
    ],
    aka: ["Snipers (Trackers)"],
  }),
  unit(F, {
    id: "lychguard", name: "Lychguard", tier: "B", role: "melee", label: L("Mêlée d’élite, bloqueurs", "Elite melee, blockers"), building: "tomb-citadel",
    cost: { dominion: 50, note: L("50 Dominion de base : cher.", "50 Dominion base: costly.") }, weapons: [w("Mêlée", "melee", "Protège les tireurs", "Protects shooters")],
    strong: [L("Bloquer un point précis", "Blocking a specific point")], weak: [L("Pas de blocage, chers, fragiles", "No block chance, costly, fragile"), "beast-snagga-boyz", "bladeguard-veterans"],
    opinions: [
      o(TAVU, "beta", "B : « juste des bloqueurs » ; utiles pour gagner du temps.", "B: “just blockers”; useful to buy time."),
      o(BI, "beta", "B : ne valent que comme Lychguard jetables ressuscités en boucle. Deviendrait A à environ 30 Dominion.", "B: only worth it as disposable Lychguard resurrected in a loop. Would be A at about 30 Dominion."),
      o(TOP3, "beta", "Déconseillés : jugés faibles.", "Not recommended: judged weak."),
    ],
    aka: ["Factionnaire"],
  }),
  unit(F, {
    id: "skorpekh-destroyers", name: "Skorpekh Destroyers", tier: "B", role: "melee", label: L("Mêlée mobile", "Mobile melee"), building: "destroyer-crypt",
    hp: "2 550 pour 3 modèles", armor: "5 (pénétration 5)", cost: { dominion: 40, note: L("40 Dominion de base.", "40 Dominion base.") }, squad: "3",
    weapons: [w("Hyperphase Reap Blade", "melee", "Mêlée polyvalente", "Versatile melee")],
    strong: [L("Les flancs et la capture", "Flanks and capture")], weak: [L("Dégâts moyens : ne battent pas toujours les Beast Snagga", "Average damage: do not always beat Beast Snagga")],
    opinions: [
      o(TAVU, "beta", "A : excellente mêlée, haute mobilité, améliorables ; aussi rattachés au Lord.", "A: excellent melee, high mobility, upgradable; also attached to the Lord."),
      o(BI, "beta", "B : les plus rapides des Necrons ; deviendraient A à environ 25 Dominion.", "B: the fastest Necrons; would be A at about 25 Dominion."),
      o(TOP3, "beta", "Chers pour leurs PV sur le patch 1.0 : déconseillés.", "Costly for their HP on patch 1.0: not recommended."),
    ],
    aka: ["Scorpekh Destroyers"],
  }),
  unit(F, {
    id: "lokhust-heavy-destroyers", name: "Lokhust Heavy Destroyers", tier: "A", role: "armor", label: L("Appui à longue portée", "Long-range support"), building: "destroyer-crypt",
    hp: "~2 000 (un modèle)", unc: ["hp"], weapons: [w("Enmitic Exterminator", "ranged", "Cadence élevée contre armure légère", "High rate against light armor"), w("Gauss Destructor", "ranged", "Cadence faible, anti-véhicule", "Low rate, anti-vehicle")],
    strong: [L("Véhicules et structures (canon anti-char)", "Vehicles and structures (anti-tank cannon)"), L("Raser les postes d’écoute", "Razing listening posts")], weak: [L("Lent", "Slow")],
    opinions: [o(TAVU, "beta", "Bas de A : portée supérieure à tout ; il ne le joue que contre beaucoup de véhicules.", "Low A: range above everything; he only plays it against many vehicles."), o(TOP3, "beta", "« Pas mauvais » sur le patch 1.0, plus intéressant que le corps à corps.", "“Not bad” on patch 1.0, more interesting than melee.")],
    aka: ["Locust Heavy Destroyer", "Lokust"],
  }),
  unit(F, {
    id: "canoptek-spyder", name: "Canoptek Spyder", tier: "S", role: "support", label: L("Couteau suisse", "Swiss knife"), building: "canoptek-foundry",
    cost: { dominion: 25 }, weapons: [w("Combat Protocols", "ranged", "Arme améliorée, tir", "Improved weapon, ranged"), w("Swarm Fabrication", "melee", "Déploie un squad de Scarabs", "Deploys a Scarab squad")],
    strong: [L("Pose les Tomb Pylons n’importe où", "Builds Tomb Pylons anywhere"), L("Très bon DPS en mêlée contre l’infanterie", "Very good melee DPS against infantry")], weak: [L("Peu de PV", "Low HP")],
    opinions: [
      o(BI, "beta", "S : pylônes, vol, tir et Scarabs ; seul problème, peu de PV.", "S: pylons, theft, fire and Scarabs; the only issue is low HP."),
      o(TAVU, "beta", "C : faible au combat, valeur d’utilité ; bon en 2v2/3v3, trop de mise en place en 1v1.", "C: weak in combat, utility value; good in 2v2/3v3, too much setup in 1v1."),
    ],
    aka: ["Canoptek Spider", "Aragnide Canoptek"],
  }),
  unit(F, {
    id: "canoptek-wraith", name: "Canoptek Wraith", tier: "S", role: "melee", label: L("Mêlée lourde phasante", "Phasing heavy melee"), building: "canoptek-foundry",
    cost: { dominion: 55, note: L("55 Dominion au départ.", "55 Dominion at start.") }, armor: "Compte comme un véhicule",
    weapons: [w("Particle Caster", "ranged", "Armure légère", "Light armor"), w("Transdimensional Beamer", "ranged", "Blindés", "Armored targets"), w("Hyperphasing", "melee", "Invulnérable en se déplaçant vers une cible", "Invulnerable while moving to a target")],
    strong: [L("Gagne presque tous les accrochages", "Wins almost every skirmish"), L("Capture des points", "Captures points")], weak: [L("Il faut de l’anti-char ou du nombre", "Needs anti-tank or numbers")],
    opinions: [
      o(TAVU, "beta", "S : le meilleur choix une fois la fonderie construite ; 40 % de blocage, bon rapport coût/efficacité.", "S: the best choice once the foundry is built; 40 % block, good cost-efficiency."),
      o(BI, "beta", "S : auto-take dans la plupart des parties, en prendre au moins un tôt.", "S: auto-take in most games, take at least one early."),
      o(TOP3, "beta", "Selon lui l’unité la plus forte du patch 1.0 : frontline mobile qui force la mêlée ; hyperphase à environ 30 % de PV pour rentrer à la maison (transcrit « Spectre »).", "In his view the strongest unit on patch 1.0: mobile frontline that forces melee; hyperphase at about 30 % HP to go home (transcribed “Spectre”)."),
    ],
    aka: ["Spectre Canoptek"],
  }),
  unit(F, {
    id: "canoptek-doomstalker", name: "Canoptek Doomstalker", tier: "B", role: "armor", label: L("Anti-blindés très lourd", "Very heavy anti-armor"), building: "canoptek-foundry",
    cost: { dominion: 115, note: L("110 à 120 Dominion de base.", "110 to 120 Dominion base.") }, weapons: [w("Rayon laser", "ranged", "Explose à l’impact : dégâts de zone sur un squad", "Explodes on impact: area damage on a squad")],
    strong: [L("Les véhicules et les Knights", "Vehicles and Knights")], weak: [L("Très cher et lent", "Very costly and slow")],
    opinions: [o(BI, "beta", "B : énormes dégâts (plus que le Monolith), à construire après le « secure » ; A vers 55-60 Dominion.", "B: huge damage (more than the Monolith), build after “secure”; A at about 55-60 Dominion."), o(TAVU, "beta", "Comme un Monolith bon marché, plus rapide.", "Like a cheap Monolith, faster.")],
    aka: ["Doomstalker"],
  }),
  unit(F, {
    id: "triarch-stalker", name: "Triarch Stalker", tier: "C", role: "armor", label: L("Marcheur polyvalent", "All-round walker"), building: "tomb-citadel",
    cost: { dominion: 45, note: L("45 Dominion de base, +10 à 15 pour l’amélioration anti-véhicule.", "45 Dominion base, +10 to 15 for the anti-vehicle upgrade.") },
    weapons: [w("Heat Ray", "ranged", "Dispersé : infanterie courte portée ; concentré : blindés moyenne portée", "Dispersed: short-range infantry; focused: medium-range armor"), w("Twin Heavy Gauss Cannon", "ranged", "Anti-blindé, cadence faible", "Anti-armor, low rate")],
    strong: [L("Outriders SM et Death Copters", "SM Outriders and Death Copters"), L("Efface les postes d’écoute", "Clears listening posts")], weak: [L("Ne se ressuscite pas", "Cannot be resurrected")],
    opinions: [
      o(BI, "beta", "C en bêta (devrait être B après correctifs) : lent, lance-flammes inutile contre l’infanterie.", "C in the beta (should be B after fixes): slow, flamer useless against infantry."),
      o(TAVU, "beta", "A fort : polyvalent à toutes les portées, plutôt anti-char.", "Strong A: versatile at every range, mostly anti-tank."),
      o(TOP3, "beta", "Rare : utile s’il manque des Wraiths.", "Rare: useful if you lack Wraiths."),
    ],
    unc: ["cost"], aka: ["Rôdeur du Triarch"],
  }),
  unit(F, {
    id: "monolith", name: "Monolith", tier: "B", role: "armor", label: L("Quasi-bâtiment téléportable", "Teleporting near-building"), building: "tomb-citadel",
    cost: { dominion: 120, note: L("120 Dominion de base ; A vers 60.", "120 Dominion base; A at about 60.") },
    weapons: [w("Tir lourd", "ranged", "Énorme zone de dégâts", "Huge damage area"), w("Eternity Gate", "ranged", "Point de déploiement des unités en réserve", "Deployment point for reserve units")],
    strong: [L("Sécurise des zones, renforce l’armée", "Secures areas, reinforces the army")], weak: [L("Très lent, ne peut pas chasser", "Very slow, cannot chase")],
    opinions: [o(TAVU, "beta", "« Meilleure unité » : très tanky, il en veut toujours un ; deux options en combat, se téléporter dehors ou dedans.", "“Best unit”: very tanky, he always wants one; two combat options, teleport out or in."), o(TOP3, "beta", "Plus un bâtiment qu’une unité : à placer loin derrière l’armée comme point de réserve.", "More a building than a unit: place far behind the army as a reserve point.")],
  }),
  unit(F, {
    id: "ctan-shard", name: "C’tan Shard of the Void Dragon", tier: "C", role: "ultimate", label: L("Monstre volant, unité ultime", "Flying monster, ultimate unit"), building: "tomb-citadel",
    hp: "~10 000", armor: "6", unc: ["hp"], cost: { dominion: 150, note: L("150 Dominion de base ; environ 60 avec 6 Power Crucibles.", "150 Dominion base; about 60 with 6 Power Crucibles.") },
    weapons: [w("Spear of the Void Dragon", "ranged", "Projectile à dégâts de zone", "Area-damage projectile"), w("Matter Absorption", "melee", "Blesse les véhicules et se soigne", "Hurts vehicles and heals"), w("Hyperphasic Recall", "melee", "Invulnérable, puis retour en réserve", "Invulnerable, then back to reserve")],
    strong: [L("Les armées rapides", "Fast armies"), L("Les véhicules ennemis", "Enemy vehicles")], weak: [L("Injouable sans Power Crucibles", "Unplayable without Power Crucibles"), L("Une seule possible", "Only one allowed")],
    opinions: [o(BI, "beta", "C en bêta : B-A vers 60 Dominion, A vers 45.", "C in the beta: B-A at about 60 Dominion, A at about 45."), o(TAVU, "beta", "Bas de A : plus mobile que le Monolith ; Dragon contre armées rapides, Monolith contre armées lentes.", "Low A: more mobile than the Monolith; Dragon against fast armies, Monolith against slow ones."), o(TOP3, "beta", "Une seule possible, très chère : ne pas l’activer avant le très tard ; replier dès qu’il a peu de PV.", "Only one, very costly: do not activate before very late; fall back as soon as he is low.")],
    aka: ["Void Dragon", "Avatar"],
  }),
];

export const NEC_COMMANDERS: Commander[] = [
  commander(F, {
    id: "skorpekh-lord", name: "Skorpekh Lord", tier: "S", label: L("Commandant de mêlée", "Melee commander"), hp: "~2 200", invuln: "15 %",
    weapons: [w("Fencing claw + hyperphase harvester", "melee", "Armes de base", "Base weapons"), w("Twin Hyperphase Harvesters", "melee", "Véhicules, zone", "Vehicles, area"), w("Twin Fencing Claws", "melee", "Infanterie, dégâts dans le temps", "Infantry, damage over time"), w("Hyperphase Blade", "melee", "Polyvalent, renverse ou étourdit", "Versatile, knocks down or stuns")],
    gear: [L("Murderous Reanimation : forte régénération, interdit la retraite", "Murderous Reanimation: strong regeneration, forbids retreat"), L("Ingrained Superiority : rafale qui blesse et réduit l’armure", "Ingrained Superiority: burst that hurts and reduces armor"), L("Protocol of the Eternal Revenant : retour à la Citadelle à 0 PV", "Protocol of the Eternal Revenant: back to the Citadel at 0 HP"), L("Eternal Madness : berserk", "Eternal Madness: berserk"), L("Interdimensional Portal : déploie un Skorpekh Destroyer (environ 50 Dominion)", "Interdimensional Portal: deploys a Skorpekh Destroyer (about 50 Dominion)")],
    stratagem: L("Solar Pulse / Eclipse : réduit les dégâts subis par toute l’armée et annule le couvert", "Solar Pulse / Eclipse: reduces damage taken by the whole army and cancels cover"),
    strong: ["skorpekh-destroyers"], weak: [L("Déconseillé dans l’armée principale", "Not advised in the main army")],
    opinions: [o(TAVU, "beta", "S, son premier choix : très tanky, invocation gratuite de Destroyers toutes les 3-4 minutes.", "S, his first pick: very tanky, free Destroyer summons every 3-4 minutes."), o(TOP3, "beta", "Son seul commandant : envoyé seul sur un flanc pour raser des points.", "His only commander: sent alone on a flank to raze points.")],
    cost: { note: L("Besoin de Citadelle niveau 1 ; coût exact absent des sources.", "Needs Citadel level 1; exact cost missing from sources.") }, unc: ["cost"],
  }),
  commander(F, {
    id: "chronomancer", name: "Chronomancer", tier: "B", label: L("Commandant de contrôle du temps", "Time-control commander"), hp: "~2 000", armor: "6", invuln: "40 %",
    weapons: [w("Aeon Stave", "ranged", "Annule les invulnérables", "Cancels invulnerables"), w("Channel Aeon Stave", "ranged", "Dégâts et ralentissement", "Damage and slow")],
    gear: [L("Chronometron : annule les projectiles et ralentit autour", "Chronometron: cancels projectiles and slows around"), L("Photonic Transubjugator : leurre", "Photonic Transubjugator: decoy"), L("Metallodermal Tesla Weave : éclair de zone", "Metallodermal Tesla Weave: area lightning"), L("Auto-Divinator : points de commandement + invulnérable", "Auto-Divinator: command points + invulnerable"), L("Dimensional Sanctum : téléportation", "Dimensional Sanctum: teleportation"), L("Reanimation Crypts : galeries plus rapides", "Reanimation Crypts: faster galleries"), L("Cyanosis of Eradication : plus de dégâts sur la matrice", "Cyanosis of Eradication: more damage on the matrix"), L("Canoptek Vault Protocols : déploie une unité Canoptek", "Canoptek Vault Protocols: deploys a Canoptek unit")],
    stratagem: L("Production des structures et résurrections plus rapides (nom approximatif)", "Faster structure production and resurrections (approximate name)"),
    strong: [L("Annule les invulnérables, ralentit", "Cancels invulnerables, slows")], weak: [L("Lent, retraite difficile ; ne blesse que par ses capacités", "Slow, hard to retreat; only damages through abilities")],
    opinions: [o(TAVU, "beta", "B : utile mais lent ; il n’y a que deux commandants Necrons.", "B: useful but slow; there are only two Necron commanders."), o("Patch 1.0.5", "1.0.5", "Rendu moins increvable par le patch du 04/12.", "Made less durable by the 4 December patch.")],
    aka: ["Thothmek"],
  }),
];

export const NEC_BUILDINGS: Building[] = [
  building(F, {
    id: "tomb-citadel", name: "Tomb Citadel", bk: "hq", label: L("QG à 4 niveaux", "HQ with 4 levels"),
    cost: { dominion: 15, note: L("Niveaux II / III / IV : 15 / 55 / 80 Dominion.", "Levels II / III / IV: 15 / 55 / 80 Dominion.") },
    produces: ["scarabs", "necron-warriors", "immortals", "deathmarks", "lychguard", "triarch-stalker", "monolith", "ctan-shard", "skorpekh-lord", "chronomancer"],
    researches: [L("Engramatic Imprinting : +25 % de dégâts des Warriors", "Engramatic Imprinting: +25 % Warrior damage"), L("Territorial Imperative : +25 % de dégâts des Protocol Relays", "Territorial Imperative: +25 % Protocol Relay damage"), L("Relentless Expansion : +50 % de portée d’extension de la matrice", "Relentless Expansion: +50 % matrix extension range"), L("Superior Necrodermis : −25 % de dégâts de zone subis", "Superior Necrodermis: −25 % area damage taken")],
    opinions: [o("Dawn of War Central", "beta", "Monter de niveau seulement quand l’économie est solide et le territoire sécurisé, sans minutage fixe. Deux recherches gratuites dès le début : toujours les lancer tôt.", "Tech up only with a solid economy and secured territory, no fixed timing. Two free researches from the start: always start them early.")],
    unc: ["cost"],
  }),
  building(F, {
    id: "canoptek-foundry", name: "Canoptek Foundry", bk: "production", label: L("Unités Canoptek", "Canoptek units"), requires: L("Se pose sur la matrice, qu’elle étend", "Built on the matrix, which it extends"),
    produces: ["scarabs", "canoptek-spyder", "canoptek-wraith", "canoptek-doomstalker"],
    researches: [L("Nano Assembly Protocols : +2 armure des unités de la Fonderie", "Nano Assembly Protocols: +2 armor for Foundry units"), L("Unyielding Armaments : régénération hors combat", "Unyielding Armaments: out-of-combat regeneration"), L("Accelerated Awakening : −25 % de temps de production", "Accelerated Awakening: −25 % production time")],
    opinions: [o(TOP3, "beta", "Une seule, généralement, très puissante.", "Usually just one, very powerful.")],
  }),
  building(F, {
    id: "destroyer-crypt", name: "Destroyer Crypt", bk: "production", label: L("Destroyers", "Destroyers"), requires: L("Se pose sur la matrice, qu’elle étend", "Built on the matrix, which it extends"),
    produces: ["skorpekh-destroyers", "lokhust-heavy-destroyers"],
    researches: [L("Relentless Onslaught : régénération en mêlée", "Relentless Onslaught: melee regeneration"), L("Oblivion’s Call : −25 % de temps de production", "Oblivion’s Call: −25 % production time")],
    opinions: [o("Dawn of War Central", "beta", "Skorpekh Destroyers : Citadelle niveau 3 et 4 pour les renforts de squad.", "Skorpekh Destroyers: Citadel levels 3 and 4 for squad reinforcements.")],
  }),
  building(F, {
    id: "resurrection-gallery", name: "Resurrection Gallery", bk: "tech", label: L("Résurrection gratuite", "Free resurrection"), tier: "S",
    produces: [], researches: [L("Rapid Reanimation : bonus de vitesse quand une unité du type en cours est perdue", "Rapid Reanimation: speed bonus when a unit of the current type is lost"), L("Undying Legions : unités neuves et ressuscitées à vétérance 1", "Undying Legions: new and resurrected units at veterancy 1")],
    opinions: [o(BI, "beta", "S en flexibilité : indispensable dans chaque partie, avec le Tomb Pylon.", "S in flexibility: essential in every game, with the Tomb Pylon."), o(TOP3, "beta", "Une galerie par type d’unité, chère et facile à tuer : trop dans la base = renfort lent, trop devant = catastrophe si on la perd. Jusqu’à 5 en team game.", "One gallery per unit type, costly and easy to kill: too deep = slow reinforcement, too far forward = disaster if lost. Up to 5 in team games.")],
  }),
  building(F, {
    id: "sentry-pylon", name: "Sentry Pylon", bk: "defense", label: L("Tourelle téléportable", "Teleporting turret"), tier: "B",
    cost: { dominion: 51, note: L("51 Dominion ; amélioration Gauss Exterminator : 15.", "51 Dominion; Gauss Exterminator upgrade: 15.") }, produces: [], researches: [L("Gauss Exterminator : de C à A en dégâts", "Gauss Exterminator: from C to A in damage")],
    opinions: [o(BI, "beta", "B : deux au départ, l’adversaire l’a presque toujours amélioré.", "B: two at start, the opponent has almost always upgraded it."), o(TOP3, "beta", "Se téléporte (environ 45 s de recharge) vers les zones utiles.", "Teleports (about 45 s cooldown) to useful areas.")],
  }),
  building(F, {
    id: "gauss-pylon", name: "Gauss Pylon", bk: "defense", label: L("Tour lourde", "Heavy tower"), requires: L("Citadelle niveau 3, sur la matrice", "Citadel level 3, on the matrix"),
    cost: { dominion: 98, note: L("83 à 113 Dominion (nom approximatif au transcript).", "83 to 113 Dominion (approximate name in the transcript).") }, unc: ["cost"], produces: [], researches: [],
    opinions: [o(BI, "beta", "Fort : gros PV, doit être sur du Dominion ; un toutes les 2 minutes avec environ 38 Dominion/min.", "Strong: big HP, must sit on Dominion; one every 2 minutes with about 38 Dominion/min."), o(TOP3, "beta", "La tour géante qui ne se téléporte pas : très chère, forte en fin de partie.", "The giant tower that does not teleport: very costly, strong late.")],
  }),
  building(F, {
    id: "tomb-pylon", name: "Tomb Pylon", bk: "economy", label: L("Matrice et réserve avancée", "Matrix and forward reserve"),
    produces: [], researches: [L("Nouvelle zone de matrice et destination de translocation depuis la Citadelle", "New matrix zone and translocation destination from the Citadel")],
    opinions: [o(TOP3, "beta", "Le pylône donne le creep ET l’économie : étendre avant d’améliorer les points. Fait apparaître des unités sans les faire marcher.", "The pylon gives creep AND economy: extend before upgrading points. Spawns units without walking them."), o("Haya", "beta", "Posé près de la base ennemie par le Spyder pour téléporter l’armée.", "Dropped near the enemy base by the Spyder to teleport the army.")],
    aka: ["Pylône de Tombeau"],
  }),
  building(F, {
    id: "convergence-of-dominion", name: "Convergence of Dominion", bk: "economy", label: L("Extension de la matrice", "Matrix extension"), requires: L("À bâtir DANS la matrice existante", "Must be built INSIDE the existing matrix"),
    produces: [], researches: [L("Génère du Dominion, jusqu’à un plafond", "Generates Dominion, up to a cap")],
    opinions: [o("Dawn of War Central", "beta", "Fragile et peu durable : ne pas étendre plus vite que l’armée ne peut défendre.", "Fragile and short-lived: do not extend faster than the army can defend."), o(BI, "beta", "Le build order compte moitié moins que les emplacements de construction.", "The build order matters half as much as the build locations.")],
  }),
  building(F, {
    id: "protocol-relay", name: "Protocol Relay", bk: "economy", label: L("Point de Réquisition amélioré", "Upgraded requisition point"), tier: "C",
    cost: { dominion: 15, note: L("15 Dominion par niveau, pour +2 Dominion/min : 7,5 minutes de retour sur investissement.", "15 Dominion per level, for +2 Dominion/min: 7.5 minutes to pay back.") },
    produces: [], researches: [L("Niveau 1 : plus de Dominion et production plus rapide, à détruire pour capturer", "Tier 1: more Dominion and faster production, must be destroyed to capture"), L("Niveau 2 : canon Tesla monté", "Tier 2: mounted Tesla cannon"), L("Niveau 3 : armement amélioré, éclair en chaîne", "Tier 3: improved weapons, chain lightning")],
    opinions: [o(BI, "beta", "T1 : C, T2 : D, T3 : C : le coût est identique à chaque niveau. À faire après avoir étendu et sécurisé.", "T1: C, T2: D, T3: C: the cost is the same at each level. Do it after extending and securing.")],
    aka: ["Protocol Relay T2"],
  }),
  building(F, {
    id: "power-crucible", name: "Power Crucible", bk: "economy", label: L("Réduction du coût des unités", "Unit cost reduction"),
    produces: [], researches: [L("Jusqu’à 3 par nœud d’énergie capturé ; environ −10 % de coût d’unité chacun", "Up to 3 per captured power node; about −10 % unit cost each")],
    opinions: [o(BI, "beta", "Étape « Secure » : 14 crucibles rendraient presque tout gratuit en théorie.", "The “Secure” step: 14 crucibles would make almost everything free in theory.")],
  }),
];
