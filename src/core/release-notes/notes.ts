/**
 * Release notes of 1DIFF, newest first.
 *
 * RULE: every important merge to main adds an entry at the TOP of NOTES (or new lines in today's entry),
 * written for players, in French and English, grouped by game. No technical jargon, positive tone.
 * The page /notes-de-version and the footer link read this file: nothing else to touch.
 */
export type Bilingual = { fr: string; en: string };
export type NoteGroup = { title: Bilingual; items: Bilingual[] };
export type ReleaseNote = {
  /** ISO date of the merge (YYYY-MM-DD). */
  date: string;
  title: Bilingual;
  summary: Bilingual;
  groups: NoteGroup[];
};

const b = (fr: string, en: string): Bilingual => ({ fr, en });

export const NOTES: ReleaseNote[] = [
  {
    date: "2027-01-02",
    title: b("Dofus : d'où viennent tes dégâts", "Dofus: where your damage comes from"),
    summary: b("Le suivi Kolizéum montre la part de la poussée, des coups, des poisons, des glyphes et pièges et des invocations.", "The Kolizeum tracker shows the share of pushes, hits, poisons, glyphs and traps, and summons."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("En fin de combat, ouvre la ligne « Dégâts totaux infligés » de l'onglet Statistiques, puis fais ta capture : le suivi lit le détail et te montre tes parts, combat après combat, en victoire et en défaite.", "At the end of a fight, open the \"Total damage dealt\" line of the Statistics tab, then take your screenshot: the tracker reads the details and shows your shares, fight after fight, in wins and losses."),
          b("Chaque combat du suivi se modifie : touche le crayon pour changer le résultat, les classes, la date, le pseudo, la cote, le build ou la note, ou pour le compléter avec une capture.", "Every fight of the tracker can be edited: tap the pencil to change the result, classes, date, name, rating, build or note, or to complete it with a screenshot."),
          b("Un combat déjà ajouté se complète : donne sa capture avec la ligne ouverte, le détail le rejoint sans créer de doublon.", "A fight already added can be completed: give its screenshot with the line open, and the details join it without a duplicate."),
        ],
      },
    ],
  },
  {
    date: "2027-01-01",
    title: b("Dofus : les états au-dessus des têtes", "Dofus: states over the heads"),
    summary: b("Au Poutch et au Kolizéum d'entraînement, tu vois d'un coup d'œil les états de chacun, comme dans le jeu.", "At the Poutch and in the training Kolizeum, you see everyone's states at a glance, as in the game."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Peinture de Guerre, Inébranlable, Pesanteur, Téléfrag, Intaclable... : 94 icônes d'états s'affichent au-dessus des personnages, des invocations et du Poutch, avec les tours restants.", "Paint, Unshakable, Gravity, Telefrag, Unlockable and more: 94 state icons show over characters, summons and the Poutch, with the turns left."),
          b("63 autres icônes les rejoignent : Stimulé, Vivifié, Galvanisé, Découragé, Sentence, Condamné, Tempête de Puissance, Ataraxie, Souffrance, Parade, Noa, invulnérable en mêlée ou à distance...", "63 more icons join them: Stimulated, Revitalised, Galvanised, Discouraged, Condemned, Strengthstorm, Ataraxia, Suffering, Parry, Noa, invulnerable in melee or at range and more."),
          b("Le Kolizéum d'entraînement n'a plus qu'un niveau, celui de bons joueurs : adversaires en stuff complet avec Ocre, Ivoire et Argenté Scintillant, duos et trios qui gagnent en tournoi, et un ordinateur qui joue tous ses PA et réfléchit plus longtemps.", "The training Kolizeum now has a single level, that of good players: opponents in full gear with Ochre, Ivory and Sparkling Silver Dofus, teams that win tournaments, and a computer that uses all its AP and thinks longer."),
          b("Les sorts communs se choisissent par paires, comme tes sorts de classe (Libération ou Attraction, Flamèche ou Flamiche...), et se rangent avec les autres : attaques, boosts, protections, déplacements, invocations.", "Common spells are now chosen in pairs, like your class spells (Release or Magnetism...), and are sorted with the others: attacks, boosts, protections, movement, summons."),
          b("Les sorts les plus utiles passent en premier selon ton stuff et le combat choisi : dégâts et boosts d'abord au Poutch, soins et déplacements remontés au Kolizéum.", "The most useful spells come first for your gear and the fight you choose: damage and boosts first at the Poutch, heals and movement moved up in the Kolizeum."),
          b("Nouveau au Kolizéum d'entraînement, « Mes chances de gagner » : ton équipe affronte toutes celles qui gagnent en tournoi, et tu vois ton pourcentage de victoires, classe par classe. Touche une classe pour t'entraîner contre elle.", "New in the training Kolizeum, \"My chances of winning\": your team meets all those that win in tournaments, and you see your win rate, class by class. Tap a class to train against it."),
          b("« Mon meilleur tour » arrive au Kolizéum d'entraînement : l'ordinateur te propose un tour complet, le montre sur la carte, et peut le jouer pour toi.", "\"My best turn\" comes to the training Kolizeum: the computer suggests a full turn, shows it on the map, and can play it for you."),
          b("Le Crâ a son stuff vu en vidéo : les 20 classes ont maintenant au moins un build complet à ouvrir dans La Forge. La Ponctualité d'Henual joue aussi son retour en arrière.", "The Cra has its gear seen on video: all 20 classes now have at least one full build to open in The Forge. Henual's Punctuality now plays its step back too."),
          b("Le suivi se remplit avec une capture de l'onglet Statistiques de fin de combat : classes, durée, tours et dégâts sont lus sur ton appareil, tu confirmes Victoire ou Défaite. Tu y vois aussi tes dégâts par tour et ta part dans l'équipe.", "The tracker fills in from a screenshot of the Statistics tab at the end of a fight: classes, length, turns and damage are read on your device, you confirm Win or Loss. It also shows your damage per turn and your share of the team."),
          b("Quand le jeu laisse l'onglet Statistiques vide, une capture de l'onglet Résumé suffit : gagnants, perdants, classes, durée et tours sont lus, tu touches ton personnage.", "When the game leaves the Statistics tab empty, a screenshot of the Summary tab is enough: winners, losers, classes, length and turns are read, you tap your character."),
          b("Le suivi montre aussi tes six derniers mois jour par jour, ton objectif de la semaine et tes résultats selon l'heure. Si tu joues plusieurs classes, touche-en une pour voir ses chiffres seuls.", "The tracker also shows your last six months day by day, your goal of the week and your results by time of day. If you play several classes, tap one to see its figures alone."),
          b("Tu retrouves les mêmes icônes, avec leur nom, dans la fiche de chaque combattant.", "The same icons, with their names, are in the sheet of each fighter."),
        ],
      },
    ],
  },
  {
    date: "2027-01-01",
    title: b("Dofus : les invocations ont leur tour", "Dofus: summons get their own turn"),
    summary: b("Chaque invocation joue juste après son lanceur, avec sa vignette et ses statistiques.", "Each summon plays right after its summoner, with its own portrait and stats."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Poutch et Kolizéum d'entraînement : quand tu finis ton tour, tes invocations jouent l'une après l'autre, avec leurs PA, leurs PM et leurs sorts. Celles de l'ordinateur font pareil.", "Poutch and training Kolizeum: when you end your turn, your summons play one after the other, with their own AP, MP and spells. The computer's summons do the same."),
          b("La dernière invocation posée joue en premier, comme dans le jeu, et les vignettes suivent cet ordre. Touche-les pour voir leurs statistiques et leurs sorts, ou pour les viser quand un sort est choisi.", "The last summon called plays first, as in the game, and the portraits follow that order. Tap one to see its stats and spells, or to aim at it when a spell is chosen."),
          b("Les poisons, les soins et les glyphes agissent au début ou à la fin du tour de l'invocation elle-même. Les bombes, les arbres et les bambous n'ont pas de tour, comme dans les données du jeu.", "Poisons, heals and glyphs work at the start or the end of the summon's own turn. Bombs, trees and bamboos have no turn, as in the game's data."),
        ],
      },
    ],
  },
  {
    date: "2027-01-01",
    title: b("Dofus : le mode créature arrive à l'entraînement", "Dofus: creature mode comes to training"),
    summary: b("Toutes les cases deviennent faciles à toucher, et les poussées comptent aussi pour celui qui sert d'obstacle.", "Every cell becomes easy to tap, and pushes now also count for whoever is in the way."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Poutch et Kolizéum d'entraînement : le bouton en forme de pion, à droite de l'arène, active le mode créature. Les personnages deviennent de petits pions et ne cachent plus les cases derrière eux.", "Poutch and training Kolizeum: the pawn button, on the right of the arena, turns on creature mode. Characters become small tokens and no longer hide the cells behind them."),
          b("La fiche d'un combattant s'ouvre seulement en touchant son portrait, sans sort choisi. Plus rien ne s'affiche en passant sur l'arène.", "A fighter's sheet opens only from its portrait, with no spell chosen. Nothing pops up any more when you move over the arena."),
          b("Dommages de poussée : quand un personnage est poussé contre un autre, celui qui l'arrête prend la moitié des dommages, puis chacun derrière la moitié du précédent. La prévision dit aussi la part de la poussée.", "Pushback damage: when a character is pushed into another, the one in the way takes half of the damage, then each one behind takes half of the previous. The forecast also tells the pushback share."),
        ],
      },
    ],
  },
  {
    date: "2026-12-31",
    title: b("Dofus : des adversaires plus forts à l'entraînement", "Dofus: stronger opponents in training"),
    summary: b("Au Kolizéum d'entraînement, l'ordinateur progresse avec le Pandawa, le Xélor, le Crâ et l'Ouginak.", "In training Kolizeum, the computer gets better with the Pandawa, the Xelor, the Cra and the Ouginak."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Kolizéum d'entraînement en 2v2 et 3v3 : tu peux maintenant jouer toi-même tous les personnages de ton équipe, chacun à son tour. Choisis « Moi » sous ton équipe avant de lancer le combat.", "Training Kolizeum in 2v2 and 3v3: you can now play every character of your team yourself, each in turn. Choose \"Me\" under your team before starting the fight."),
          b("Combats d'entraînement : les personnages ont de grands portraits en haut de l'écran. Un sort choisi, touche un portrait pour viser son personnage. Sans sort, le portrait ouvre sa fiche : statistiques, Dofus portés et effets en cours.", "Training fights: the characters have large portraits at the top of the screen. With a spell chosen, tap a portrait to aim at its character. Without a spell, the portrait opens its sheet: stats, Dofus worn and current effects."),
          b("Au doigt, viser est plus simple : touche une cible pour voir ce que ferait ton sort, puis « Lancer » pour valider. Plus rien ne s'affiche ni ne part avant.", "Aiming with a finger is easier: tap a target to see what your spell would do, then \"Cast\" to confirm. Nothing shows or goes off before that."),
          b("Partager un build Dofus donne maintenant un lien court, facile à coller sur Discord ou en jeu. Tes anciens liens marchent toujours.", "Sharing a Dofus build now gives a short link, easy to paste on Discord or in game. Your older links still work."),
          b("Les armes qui poussent ou attirent le font maintenant au Poutch et au Kolizéum : la Lance-Éclair de Menalt envoie sa cible 3 cases plus loin, dégâts de poussée compris.", "Weapons that push or pull now do so in the training and in Kolizeum: Menalt's Lightning Spear sends its target 3 cells away, pushback damage included."),
          b("L'Iop de l'ordinateur lance Maîtrise d'Arme avant de frapper avec son arme. En Feu, il joue Tumulte et Conquête. Son Eniripsa met Peinture de Guerre sur l'adversaire que l'Iop va pousser.", "The computer's Iop casts Weapon Skill before striking with its weapon. In Fire, it plays Tumult and Conquest. Its Eniripsa puts Warpaint on the opponent the Iop is about to push."),
          b("Au Poutch, donne aussi à ta cible des résistances critique, mêlée et distance : tous les dégâts, et « Mon meilleur tour », en tiennent compte.", "In the training, you can now give your target critical, melee and ranged resistances too: all damage, and \"My best turn\", take them into account."),
          b("Toujours au Poutch, « Dégâts par sort » montre ce que chaque sort a fait depuis le début, le plus fort en premier.", "Also in the training, \"Damage per spell\" shows what each spell has dealt since the start, strongest first."),
          b("En Kolizéum 2v2, un petit numéro sur chaque combattant donne l'ordre de jeu. La Forge affiche la version du jeu dont viennent ses données.", "In 2v2 Kolizeum, a small number on each fighter shows the turn order. The Forge shows which game version its data comes from."),
          b("Quand son Eniripsa a pris Mot Alchimique, l'ordinateur se sert vraiment des Fioles : il les pose à côté de sa cible, les remplit en la frappant, puis les fait exploser avec un second sort du même élément.", "When its Eniripsa took Alchemical Word, the computer truly uses the Vials: it lays them beside its target, fills them while hitting it, then bursts them with a second spell of the same element."),
          b("Avec un stuff dommages de poussée, l'ordinateur enchaîne maintenant ses poussées : il se place, envoie sa cible contre un mur, un bord ou un combattant, puis continue de pousser. De quoi t'entraîner contre la poussée.", "With a pushback damage gear, the computer now chains its pushes: it takes position, throws its target against a wall, an edge or a fighter, then keeps pushing. Just what you need to train against pushback."),
          b("Le Xélor de l'ordinateur prépare son deuxième tour dès le premier : Synchro, Prémonition et Cadran, puis Conservation pour se protéger, comme les joueurs que nous avons suivis en vidéo.", "The computer's Xelor sets up its second turn from the first one: Synchro, Premonition and Xelor's Dial, then Conservation for protection, like the players we followed in videos."),
          b("Son Pandawa joue Main de Pandawa, et porte deux nouveaux stuffs composés par 1DIFF, un en Eau et un en Air.", "Its Pandawa plays Pandawa's Hand, and wears two new gears made by 1DIFF, one in Water and one in Air."),
          b("Son Crâ reçoit un stuff Air composé par 1DIFF qui lui va bien mieux, et son Ouginak joue d'abord en Air.", "Its Cra gets an Air gear made by 1DIFF that suits it much better, and its Ouginak plays Air first."),
          b("L'ordinateur essaie plus de coups dans le même temps, avec toutes les classes.", "The computer tries more moves in the same time, with every class."),
          b("PA et PM : tous les sorts des 20 classes qui en donnent, en retirent ou en volent ont été relancés un par un. Conservation et Dérobade gardent leurs points pour ton tour suivant, Ronces Agressives et Périscope te donnent les PM volés, le Double du Sram rend ses 2 PM, et porter son Tonneau rend 1 PA au Pandawa.", "AP and MP: every spell of the 20 classes that gives, removes or steals them was cast again one by one. Conservation and Evasion keep their points for your next turn, Aggressive Bramble and Periscope give you the MP they steal, the Sram's Double gives its 2 MP, and lifting its Barrel gives the Pandawa 1 AP back."),
          b("Les cris de l'Osamodas, Épée Divine et Battue renforcent aussi les alliés, les Marées du Steamer changent vraiment, et Flèche de Rédemption monte à chaque retrait réussi.", "The Osamodas' cries, Divine Sword and Beaten also strengthen allies, the Foggernaut's tides really change, and Redemption Arrow grows with each successful removal."),
        ],
      },
    ],
  },
  {
    date: "2026-12-30",
    title: b("WoW : finitions après l'audit", "WoW: polish after the audit"),
    summary: b("Les fiches de classe parlent français, les classements de raid Forever s'ouvrent sur de vraies données et les pages de conseils sont plus légères.", "Class pages speak French, Forever raid rankings open on real data and the tips pages are lighter."),
    groups: [
      {
        title: b("WoW et WoW Forever", "WoW and WoW Forever"),
        items: [
          b("Les fiches de classe affichent le nom de la classe et des spécialisations en français.", "Class pages show the class and spec names in French on the French site."),
          b("Classements de raid Forever : la page s'ouvre sur une spécialisation qui a des parses, plus sur une page vide.", "Forever raid rankings: the page opens on a spec that has parses instead of an empty page."),
          b("Pages « compte requis » : plus d'erreur d'affichage au chargement.", "\"Account required\" pages: no more display error on load."),
          b("Descriptions de page remises à jour (PvP, WoW Forever) et saison de la tier list M+ en français.", "Page descriptions refreshed (PvP, WoW Forever) and the Mythic+ tier list season shown in the page language."),
          b("Pages de conseils plus légères : les conseils au-delà des premiers s'ouvrent par classe.", "Lighter tips pages: tips beyond the first ones open by class."),
        ],
      },
    ],
  },
  {
    date: "2026-12-30",
    title: b("Dofus : le Poutch et le Kolizéum rouvrent", "Dofus: the Poutch and the Kolizeum are back"),
    summary: b("Tout est à jour de la version 3.8, avec les vraies images du jeu et quatre nouvelles arènes.", "Everything is up to date with version 3.8, with the real pictures of the game and four new arenas."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Choisir un combat va plus vite sur téléphone : les deux équipes tiennent à l'écran, tes builds de la bonne classe arrivent en premier avec leur nom entier, et tes coéquipiers de la dernière fois reviennent tout seuls.", "Choosing a fight is faster on a phone: both teams fit on the screen, your builds of the right class come first with their full name, and your teammates of last time come back by themselves."),
          b("Douze objets de plus jouent tout leur effet en combat : Dofus Tacheté, Dofus du Cauchemar, Dofoozbz, Crocobur, Étreinte de Servitude, Balance-Fléau de Misère, Bouclier Miroir, Dorigami, Caraprys, Prysmaru, Prysmenvout et Supprys.", "Twelve more items play their full effect during a fight: Black-Spotted Dofus, Nightmare Dofus, Dofzzbz, Crocobur, Servitude's Embrace, Misery's Flail-Scale, Mirror Shield, Dorigami, Caraprys, Disaprys, Prywitchment and Aspryst."),
          b("Téléphone couché : le combat et La Forge laissent toute la place au jeu et aux réglages. Très grand écran : la barre montre plus de sorts d'un coup.", "Phone held sideways: the fight and the Forge leave all the room to the game and its settings. Very large screen: the bar shows more spells at once."),
          b("Au Poutch, les PA et les PM volés ou retirés comptent maintenant par points entiers, comme en jeu : Murmure te donne bien 1 PM. Et « Finir le tour » garde toujours sa place sur téléphone.", "On the Poutch, stolen or removed AP and MP now count by whole points, as in the game: Murmur does give you 1 MP. And “End turn” always keeps its place on a phone."),
          b("Nouvelle page « Builds vus en vidéo » : 29 stuffs complets joués en Kolizéum par des créateurs, pour 19 classes. Objets, conseils, vidéo d'origine, et un bouton pour les ouvrir dans La Forge ou les tester au Poutch. Au Kolizéum d'entraînement, toi et tes adversaires les portez aussi.", "New page “Builds seen in videos”: 29 full gears played in Kolizeum by creators, for 19 classes. Items, tips, the original video, and a button to open them in the Forge or try them on the Poutch. In training Kolizeum, you and your opponents wear them too."),
          b("Au Kolizéum d'entraînement, l'ordinateur joue mieux la poussée : il cherche les murs et les obstacles, se replace entre deux sorts et enchaîne. En Eniripsa, il garde la bonne distance selon son élément et prépare Mot Secret.", "In training Kolizeum, the computer plays push damage better: it looks for walls and obstacles, moves between two spells and chains them. As an Eniripsa, it keeps the right distance for its element and prepares Secret Word."),
          b("Tes adversaires portent des stuffs de créateurs vus en vidéo, tous à 12 PA et au moins 5 PM, pour les 20 classes, Crâ compris. « + 1DIFF » dans le nom veut dire que nous avons complété ce que la vidéo ne dit pas.", "Your opponents wear creators' gear seen in videos, all with 12 AP and at least 5 MP, for the 20 classes, Cra included. “+ 1DIFF” in the name means we completed what the video does not say."),
          b("Sept objets de plus jouent leur effet en combat : Dofus Ébène, Amour d'Helséphine, Ponctualité d'Henual, Audace de Dodge, Bottes du Cul Botté, Droiture de Fallanster et Pestilence de Corruption.", "Seven more items play their effect during a fight: Ebony Dofus, Helsephine's Love, Henual's Punctuality, Dodge's Audacity, Kicked Ass Boots, Fallanster's Rectitude and Corruption Pestilence."),
          b("Trois Dofus de plus jouent leur effet au Poutch et au Kolizéum d'entraînement : l'Ivoire réduit de moitié une attaque sur cinq, le Forgelave te donne un bouclier quand un adversaire te pousse, t'attire, te téléporte ou te porte, et le Cacao te protège après une attaque à distance reçue au contact d'un ennemi.", "Three more Dofus play their effect on the Poutch and in training Kolizeum: the Ivory halves one attack out of five, the Lavasmith gives you a shield when an opponent pushes, pulls, teleports or carries you, and the Cocoa protects you after a ranged attack taken next to an enemy."),
          b("Au Kolizéum d'entraînement, l'ordinateur réfléchit de nouveau à pleine puissance, même si tu es déjà venu sur le site : il joue mieux et la page reste fluide pendant son tour.", "In training Kolizeum, the computer thinks at full strength again, even if you have visited before: it plays better and the page stays smooth during its turn."),
          b("Dans La Forge, « Nouveau build » est maintenant à côté du titre, sur ordinateur comme sur téléphone. Le build en cours n'est jamais perdu : tu peux annuler, ou le retrouver dans « Mes recherches ».", "In The Forge, “New build” now sits beside the title, on computers and phones alike. The build in progress is never lost: undo, or find it in “My searches”."),
          b("La fiche d'un build montre toujours tes défenses en PvP, même à 0 : résistance poussée, résistance critiques, esquive PA et PM, tacle et fuite. Elle compte aussi ce que ta Sagesse et ton Agilité y ajoutent, comme dans le jeu.", "A build's sheet always shows your PvP defences, even at 0: pushback resistance, critical resistance, AP and MP dodge, lock and flee. It also counts what your Wisdom and Agility add to them, as in the game."),
          b("La Forge s'adapte à ta façon de jouer : un point de départ (dont « Soin et soutien »), un ou plusieurs éléments et des objectifs que tu règles un par un. Tu choisis aussi les objets à garder, même depuis un build enregistré, et ceux à écarter, jusqu'aux Dofus qui te manquent. Au survol d'un objet, ou en restant appuyé sur téléphone, sa fiche s'ouvre : stats, conditions et bonus de panoplie. Chaque Dofus affiche ses stats et son effet, comme dans le jeu.", "The Forge follows the way you play: a starting point (including “Healing and support”), one or more elements, and goals you set one by one. You also choose the items to keep, even from a saved build, and those to leave out, down to the Dofus you don't have. Hover an item, or press and hold on a phone, and its details open: stats, conditions and set bonuses. Every Dofus shows its stats and its effect, as in the game."),
          b("Nouveau dans « Mes sorts » pour le Iop et l'Eniripsa : tes 12 meilleurs sorts selon ton stuff et ton envie (frapper fort, équilibré, aider l'autre), avec le meilleur tour à jouer. Un bouton les met en premier dans ta barre.", "New in “My spells” for the Iop and the Eniripsa: your 12 best spells for your gear and what you want (hit hard, balanced, help the other), with the best turn to play. One button puts them first in your bar."),
          b("La galerie de builds est en pause, le temps de la refaire autour des stuffs vus en vidéo. « Mes builds » ne change pas.", "The build gallery is on a break while we rebuild it around the gear seen in videos. “My builds” stays the same."),
          b("Le Poutch, l'entraînement au Kolizéum, les sorts et l'atelier sont de retour, à jour de la version 3.8 du jeu.", "The Poutch, Kolizeum practice, spells and the workshop are back, up to date with version 3.8 of the game."),
          b("Les sorts, les invocations, le Poutch et les têtes de classes ont leurs vraies images. Elles sont la propriété d'Ankama Games.", "Spells, summons, the Poutch and class heads show their real pictures. They are the property of Ankama Games."),
          b("Quatre arènes du jeu à jouer : Koalaks et Kolizéum en duel, Craqueleurs et Dopeuls en équipes.", "Four arenas of the game to play: Koalaks and Kolizeum in duels, Cracklers and Dopples in teams."),
          b("Le choix du stuff au Poutch et au Kolizéum va droit au but : tes builds d'abord, trois exemples pour ta classe, et tous les autres par style, niveau et élément.", "Choosing gear at the dummy and in the Kolizeum gets to the point: your builds first, three examples for your class, and all the others by style, level and element."),
          b("L'atelier compte juste pour 18 recettes dont une quantité a changé.", "The workshop now counts right for 18 recipes with an updated quantity."),
          b("La Forge te montre trois propositions vraiment différentes, avec le point fort de chacune ; les autres sont sous « Voir plus ».", "The Forge shows three truly different proposals, each with its strong point; the others are under “See more”."),
          b("Ton équipement est prêt ? La Forge cherche sa meilleure forgemagie sans changer un seul objet, et tu peux recopier les vraies valeurs de tes objets ligne par ligne.", "Your gear is ready? The Forge finds its best magecraft without changing a single item, and you can copy the real values of your items line by line."),
          b("Retrouve tes dernières recherches dans La Forge, et compare les dégâts de deux builds sort par sort.", "Find your latest searches again in The Forge, and compare the damage of two builds spell by spell."),
          b("Au Poutch et au Kolizéum, une grande partie des effets des Dofus, des prysmaradites et des objets légendaires se joue pendant le combat. Touche ton équipement pour voir lesquels.", "At the dummy and in the Kolizeum, many effects of Dofus, prysmaradites and legendary items now play during the fight. Touch your gear to see which ones."),
          b("Eniripsa : les Fioles sont dans ta barre de sorts, prennent la couleur de ce qu'elles contiennent, et chaque effet s'écrit au-dessus de celui qui le reçoit.", "Eniripsa: Vials are in your spell bar, take the colour of what they hold, and each effect is written over whoever gets it."),
          b("Joue à deux : un allié qui frappe une Fiole pleine est soigné et renforcé. Beaucoup de sorts touchent aussi tes alliés, comme en jeu : place-toi bien !", "Play as a pair: an ally who strikes a full Vial is healed and strengthened. Many spells also hit your allies, as in the game: mind your position!"),
          b("Les effets de ton équipement et ceux de tes sorts durent ensemble : une Fiole pleine garde son bonus pour ton allié, même si tu attaques entre-temps.", "The effects of your gear and those of your spells last side by side: a full Vial keeps its bonus for your ally, even if you attack in between."),
          b("Au Poutch, passe d'un sort à sa variante d'un seul geste.", "At the dummy, switch a spell for its variant in one touch."),
          b("Les invocations ont maintenant des points de vie calculés sur le niveau de leur maître.", "Summons now have life points worked out from the level of their master."),
        ],
      },
    ],
  },
  {
    date: "2026-12-29",
    title: b("Dofus : toutes les invocations et tous les pièges dessinés", "Dofus: every summon and trap drawn"),
    summary: b("Au Poutch, chaque invocation et chaque piège a son dessin à lui, pour toutes les classes.", "On the dummy, every summon and every trap now has its own drawing, for all classes."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("84 invocations dessinées : bêtes de l'Osamodas, poupées de chiffon et arbres du Sadida, bombes du Roublard, balises du Crâ, machines du Steamer, objets animés de l'Enutrof, fées et feux de l'Eniripsa, tonneaux du Pandawa, et les autres.", "84 summons drawn: Osamodas beasts, Sadida rag dolls and trees, Roublard bombs, Cra beacons, Steamer machines, Enutrof living objects, Eniripsa fairies and fires, Pandawa barrels, and the rest."),
          b("16 pièges dessinés, chacun avec son signe : le Sram, le Roublard, le Xélor et le Crâ reconnaissent leurs pièges d'un coup d'œil.", "16 traps drawn, each with its own sign: Sram, Roublard, Xelor and Cra traps can be told apart at a glance."),
        ],
      },
    ],
  },
  {
    date: "2026-12-29",
    title: b("Dofus : tes sorts et tes objets sans quitter le Poutch", "Dofus: your spells and items without leaving the dummy"),
    summary: b("Change un sort ou un objet par-dessus le combat et vois tout de suite la différence.", "Change a spell or an item over the fight and see the difference at once."),
    groups: [
      {
        title: b("Tout le site", "The whole site"),
        items: [
          b("Le site tient mieux la charge quand vous êtes nombreux en même temps.", "The site copes better when many of you visit at the same time."),
        ],
      },
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Le Poutch, l'entraînement au Kolizéum, les sorts et l'atelier font une courte pause, le temps de recevoir de nouvelles données de jeu. La Forge, tes builds et tes combats restent ouverts.", "The Poutch, Kolizeum practice, spells and the workshop take a short break while they receive new game data. The Forge, your builds and your fights stay open."),
          b("Les 20 classes ont maintenant leur portrait dessiné par 1DIFF partout sur le site.", "All 20 classes now have their own portrait, drawn by 1DIFF, across the site."),
          b("Les 20 classes se jouent maintenant avec tous leurs sorts, au Poutch et au Kolizéum : bombes et murs du Roublard, portails de l'Eliotrope, Bellauras de la Bellaphone, masques du Zobal, Téléfrags du Xélor, tourelles, runes, poupées et cartes. Dis-nous si un sort te surprend !", "All 20 classes now play with every one of their spells, at the dummy and in the Kolizeum: Rogue bombs and walls, Eliotrope portals, Bellaphone auras, Masqueraider masks, Xelor Telefrags, turrets, runes, dolls and cards. Tell us if a spell surprises you!"),
          b("Tu vois sur le plateau les murs entre les bombes, les portails numérotés et la zone de chaque Bellaura.", "The board shows the walls between bombs, the numbered portals and the area of each Bellaura."),
          b("L'ordinateur a un plan de jeu pour chaque classe : le Crâ garde ses distances, le Sacrieur vient au contact, l'Osamodas reste derrière ses invocations.", "The computer has a game plan for each class: the Cra keeps its distance, the Sacrier comes to contact, the Osamodas stays behind its summons."),
          b("L'ordinateur réfléchit bien plus vite avec beaucoup de classes : il essaie jusqu'à 4 fois plus de coups avant de jouer, et ça se voit surtout avec l'Huppermage et le Crâ.", "The computer thinks much faster with many classes: it tries up to 4 times more moves before it plays, which shows most with the Huppermage and the Cra."),
          b("Le plateau se lit mieux : touche un portail pour voir par où tu ressors, la zone d'une Bellaura est plus nette et les barres de vie ne se cachent plus entre elles.", "The board reads better: touch a portal to see where you come out, the area of a Bellaura is clearer and life bars no longer hide one another."),
          b("L'Osamodas se joue en entier, au Poutch et au Kolizéum : Pacte Bestial, Cortège Sauvage, Communion Animale, Martinet, Laisse et Relais Spirituel, Serres du Vautour, les deux Gobgobs et tous les sorts de tes invocations.", "The Osamodas is played in full, at the dummy and in the Kolizeum: Bestial Pact, Wild Procession, Animal Communion, Spiritual Leash, Vulture Talons, both Gobgobs and every spell of your summons."),
          b("Le Sacrieur aussi : ta vie compte. Règle-la au Poutch, vois ta Souffrance monter avec tes dégâts, et joue Sacrifice, Punition, Berserk ou le Rituel de Jashin.", "The Sacrier too: your HP counts. Set it at the dummy, see your Pain rise along with your damage, and play Sacrifice, Punishment, Berserk or the Jashin Ritual."),
          b("Au Kolizéum d'entraînement, l'ordinateur joue mieux et plus vite quand il y a des invocations : il utilise ses PA jusqu'au bout, frappe aussi les invocations à côté de lui et sait faire exploser la Sacrifiée.", "In Kolizeum training, the computer plays better and faster with summons around: it uses all its AP, strikes the summons next to it and can blow up the Sacrificial Doll."),
          b("Tous les sorts du Féca se jouent en entier, au Poutch et au Kolizéum : glyphes posés sous n'importe qui, armures élémentaires, Étoile du Berger, Lanterne, Égide, Barrière, Renfort, Excursion, Mise en Garde.", "Every Feca spell is played in full, at the dummy and in the Kolizeum: glyphs laid under anyone, elemental armours, Star of the Shepherd, Lantern, Aegis, Barrier and more."),
          b("Tous les sorts du Iop aussi : Friction, Massacre, Sentence, Tempête de Puissance, Épée du Jugement, Agitation et Fureur gardent la mémoire de tes lancers.", "Every Iop spell too: Friction, Massacre, Sentence and the others now remember what you cast before."),
          b("« Mes sorts » et tes objets s'ouvrent dans un panneau, au Poutch : ton choix compte tout de suite et reste dans ton build, avec un bouton Annuler.", "“My spells” and your items open in a panel at the dummy: your choice counts at once and stays in your build, with an Undo button."),
          b("Au Kolizéum d'entraînement, choisis tes sorts juste avant de lancer le combat.", "In Kolizeum training, choose your spells right before the fight starts."),
          b("La croix te ramène au build que tu testais, et le bouton du mode dit où tu es.", "The cross takes you back to the build you were testing, and the mode button says where you are."),
          b("Menus plus clairs : « Poutch et Kolizéum », « Compétition », et tes builds juste après La Forge.", "Clearer menus: “Poutch and Kolizeum”, “Competition”, and your builds right after The Forge."),
          b("Sur téléphone, les longues listes et tes builds tiennent mieux à l'écran.", "On a phone, long lists and your builds fit the screen better."),
        ],
      },
    ],
  },
  {
    date: "2026-12-29",
    title: b("Dofus : le Forgelance au complet", "Dofus: the full Forgelance"),
    summary: b("Les 44 sorts du Forgelance se jouent au Poutch et au Kolizéum, et tu vois toujours où est ta Lance.", "All 44 Forgelance spells can be played on the dummy and in the Kolossium, and you always see where your Lance is."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("La Lance se dresse sur la carte. Au-dessus des sorts, une barre dit si tu l'as en main ou si elle est au sol, et explique comment elle marche.", "The Lance stands on the board. Above the spells, a bar says whether you hold it or it is on the ground, and explains how it works."),
          b("Un repère sur chaque sort dit s'il pose la Lance, s'il part d'elle ou s'il la rappelle.", "A mark on each spell says whether it lays the Lance, goes off from it or calls it back."),
          b("Au Poutch, les boucliers, soins, poisons, glyphes et états de toutes les classes se jouent aussi.", "On the dummy, the shields, heals, poisons, glyphs and states of every class can be played too."),
          b("« Mon meilleur tour » sait jouer avec la Lance.", "\"My best turn\" knows how to play with the Lance."),
        ],
      },
    ],
  },
  {
    date: "2026-12-29",
    title: b("Dofus : l'ordinateur joue toujours son tour", "Dofus: the computer always plays its turn"),
    summary: b("Un combat d'entraînement ne peut plus rester bloqué sur « Ton adversaire réfléchit ».", "A training fight can no longer stay stuck on \"Your opponent is thinking\"."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Au Kolizéum, l'ordinateur répond même quand le site vient d'être mis à jour ou que la connexion coupe.", "In the Kolossium, the computer answers even right after a site update or when the connection drops."),
        ],
      },
    ],
  },
  {
    date: "2026-12-29",
    title: b("Dofus : les états entrent au Kolizéum", "Dofus: states enter the Kolossium"),
    summary: b("Pesanteur, Stabilisation, invisibilité : les états comptent maintenant dans tes combats d'entraînement.", "Gravity, Stabilisation, invisibility: states now count in your training fights."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Pesanteur, Enraciné, Indéplaçable, Inébranlable, Pacifiste, Insoignable et Affaibli agissent comme en jeu, pour toi comme pour l'ordinateur.", "Gravity, Rooted, Unmovable, Unshakable, Pacifist, Unhealable and Weakened work as in the game, for you and for the computer."),
          b("Un combattant invisible n'est plus montré qu'à sa dernière position connue. Un coup, un choc ou un sort de repérage le révèle.", "An invisible fighter is only shown where it was last seen. A blow, a bump or a detection spell reveals it."),
          b("Chaque état a son icône au-dessus du combattant, et sa règle est écrite dans la fiche du sort.", "Each state has its icon above the fighter, and its rule is written on the spell card."),
          b("L'érosion, les soins réduits, le gain de vie et les effets écourtés sont joués aussi.", "Erosion, reduced healing, extra life and shortened effects are played too."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : choisis tes sorts et leurs variantes", "Dofus: choose your spells and their variants"),
    summary: b("Un build réunit maintenant tes objets, tes caractéristiques et tes sorts.", "A build now brings together your items, your characteristics and your spells."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Dans La Forge, l'onglet Sorts te fait choisir, pour chaque paire, le sort ou sa variante. Tes choix sont gardés avec le build.", "In The Forge, the Spells tab lets you choose, for each pair, the spell or its variant. Your choices are kept with the build."),
          b("Au Poutch et au Kolizéum, seuls les sorts choisis apparaissent, pour toi comme pour les combattants de l'ordinateur.", "In the Poutch and the Kolossium, only the chosen spells appear, for you and for the computer's fighters."),
          b("Tes builds déjà enregistrés reçoivent un choix de départ selon leur élément. Tu peux le changer quand tu veux.", "Your saved builds get a first choice based on their element. You can change it whenever you like."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : les informations du combat, comme en jeu", "Dofus: fight information, as in the game"),
    summary: b("Passe la souris sur un sort ou un combattant pour tout savoir, et vois d'un coup d'œil quand un sort revient.", "Hover a spell or a fighter to know everything, and see at a glance when a spell comes back."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Survole un sort, ou garde le doigt dessus : portée, zone, lancers, récupération, dégâts normaux et critiques avec ton stuff, et chaque effet.", "Hover a spell, or hold your finger on it: range, area, casts, cooldown, normal and critical damage with your gear, and each effect."),
          b("Au Kolizéum, survole un combattant pour voir sa fiche : vie, PA, PM, résistances, dommages, tacle et esquives, bonus du moment compris. Sur téléphone, touche-le.", "In the Kolossium, hover a fighter to see its sheet: life, AP, MP, resistances, damage, lock and dodges, current bonuses included. On a phone, tap it."),
          b("Un sablier et un chiffre montrent les tours avant le retour d'un sort. Un bandeau rouge montre les PA qui manquent.", "An hourglass and a number show the turns before a spell comes back. A red band shows the AP you lack."),
          b("Duel et Emprise arrivent dans les sorts de l'Iop au Kolizéum. Les sorts que notre combat ne joue pas encore sont visibles et signalés.", "Duel and Grip join the Iop's spells in the Kolossium. The spells our fight does not play yet are shown and marked."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : des dégâts plus justes, le choix du stuff et un journal plus clair au Kolizéum", "Dofus: truer damage, the choice of gear and a clearer fight log in the Kolossium"),
    summary: b("L'Iop frappe enfin comme il faut, plus de 30 sorts d'autres classes font leurs dégâts, et tes builds sont proposés pour chaque combattant.", "The Iop hits as it should at last, over 30 spells of other classes deal their damage, and your builds are offered for each fighter."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Iop : Concentration fait ses dégâts, Zénith compte tes PM restants, Tumulte gagne des dégâts par ennemi touché et Épée du Jugement frappe une seconde fois.", "Iop: Concentration deals its damage, Zenith counts the MP you have left, Tumult gains damage for each enemy hit, and Sword of Judgment strikes a second time."),
          b("Plus de 30 sorts qui ne faisaient aucun dégât frappent maintenant, dont 13 du Pandawa.", "Over 30 spells that dealt no damage now hit, 13 of them for the Pandawa."),
          b("Sorts de zone : 10 % de dégâts en moins par case d'écart avec le centre, comme dans les données du jeu.", "Area spells: 10% less damage for each cell away from the centre, as in the game's data."),
          b("Au Kolizéum, « Classe et stuff » ouvre le choix de chaque combattant, avec tes builds en premier.", "In the Kolossium, “Class and gear” opens the choice for each fighter, with your builds first."),
          b("Le stuff de départ suit la classe : l'Iop commence en Terre.", "The starting gear follows the class: the Iop starts with Earth."),
          b("Un clic ou un toucher n'importe où sur un combattant ouvre le choix de sa classe et de son stuff.", "A click or a tap anywhere on a fighter opens the choice of its class and gear."),
          b("Le journal de combat se lit d'un coup d'œil : lignes plus courtes, dégâts et cible bien visibles, déplacements résumés et barre de défilement discrète. Il reste en place quand tu relis un tour.", "The fight log reads at a glance: shorter lines, damage and target in plain sight, moves summed up and a quiet scrollbar. It stays put while you read a turn again."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : un onglet « S'entraîner » et des pages plus courtes sur téléphone", "Dofus: a “Train” tab and shorter pages on phones"),
    summary: b("Le Poutch, le Kolizéum et le test de classe ont leur propre onglet, et le Poutch colle à de vrais coups du jeu.", "The Poutch, the Kolossium and the class test get their own tab, and the Poutch matches real hits from the game."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Nouvel onglet « S'entraîner » : Le Poutch et « Quelle classe jouer ? » s'y trouvent maintenant.", "New “Train” tab: The Poutch and “Which class to play?” now live there."),
          b("Dégâts du Poutch comparés à sept vrais coups de sorts du jeu : les sept tombent juste. Résistances et armes restent à vérifier.", "Poutch damage compared with seven real spell hits from the game: all seven match. Resistances and weapons are still to be checked."),
          b("Kolizéum : un lanceur bloqué pendant son propre recul prend lui aussi les dommages de poussée.", "Kolossium: a caster blocked while moving back takes the pushback damage too."),
          b("Kolizéum : un bouton « Accélérer » raccourcit les tours des autres joueurs.", "Kolossium: a “Speed up” button shortens the other players' turns."),
          b("Sur téléphone, les boutons de La Forge restent sous le pouce, et la galerie, l'atelier, les vidéos et les fiches de classe sont beaucoup plus courts.", "On phones, La Forge's buttons stay within reach of your thumb, and the gallery, workshop, videos and class pages are much shorter."),
          b("Un build ou un combat supprimé par erreur revient avec « Annuler ».", "A build or a fight deleted by mistake comes back with “Undo”."),
          b("Mes builds montre lesquels sont publiés dans la galerie, et permet de les en retirer.", "My builds shows which ones are in the gallery, and lets you take them out."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("AoE IV et Pokémon : plus de conseils de créateurs", "AoE IV and Pokémon: more creator tips"),
    summary: b("Des conseils tirés des vidéos de la semaine, sur les fiches de civilisation et de Pokémon.", "Tips taken from this week's videos, on the civilization and Pokémon pages."),
    groups: [
      {
        title: b("Age of Empires IV", "Age of Empires IV"),
        items: [
          b("Le MVP affiché sur les cartes et les lignes de partie est maintenant toujours celui de l'analyse de la partie.", "The MVP shown on game cards and rows is now always the one named in the game's analysis."),
          b("Mes parties : la note, l'Elo et la date sont alignés d'une ligne à l'autre, une partie en cours est marquée « En cours », et la note d'une partie tout juste finie arrive en quelques minutes au lieu d'une heure.", "My games: rating, Elo and date line up from one row to the next, a game being played is marked \"In progress\", and the rating of a game just finished shows within minutes instead of an hour."),
          b("Sur ton profil, les 4 dernières parties réunissent maintenant tous tes comptes reliés. Toi seul les vois ainsi, une fois connecté.", "On your profile, the 4 latest games now bring all your linked accounts together. Only you see them this way, once signed in."),
          b("223 conseils de créateurs de plus, tirés des vidéos du 18 au 28 décembre, avec le lien vers chaque vidéo.", "223 more creator tips, taken from the videos of December 18 to 28, with a link to each video."),
        ],
      },
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("146 conseils de plus sur le règlement M-D, rangés sur les fiches des Pokémon concernés.", "146 more tips on the M-D regulation, shown on the pages of the Pokémon they are about."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : l'e-sport du KTA arrive sur 1DIFF", "Dofus: KTA esports arrive on 1DIFF"),
    summary: b("Tournois, résultats, et les classes qui gagnent vraiment en 3v3.", "Tournaments, results, and the classes that really win in 3v3."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Un onglet « Compétition » dans le menu : les prochains tournois du KTA avec leurs inscriptions, et les podiums des derniers.", "A \"Competition\" tab in the menu: the coming KTA tournaments with their registration dates, and the podiums of the last ones."),
          b("Les classes en tournoi : combien d'équipes jouent chaque classe, combien gagnent avec, et les trios les plus joués.", "Classes in tournament: how many teams play each class, how many win with it, and the most played trios."),
          b("Chaque tournoi a sa page : classement, joueurs, et les classes alignées dans chaque combat.", "Each tournament has its page: standings, players, and the classes fielded in every fight."),
          b("Données relayées avec l'accord du KTA. Merci à eux !", "Data shared with the KTA's consent. Thanks to them!"),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : les conseils des meilleurs joueurs, classe par classe", "Dofus: advice from the best players, class by class"),
    summary: b("Plan de jeu, stuff, matchups et réflexes de joueurs classés premiers de leur classe, sur chaque fiche.", "Game plans, gear, matchups and reflexes from players ranked first with their class, on each class page."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Dix classes ont leurs conseils : Sacrieur, Iop, Steamer, Huppermage, Pandawa, Zobal, Sram, Crâ, Sadida et Xélor. Ils sont rangés par sujet, les plus simples d'abord.", "Ten classes have their tips: Sacrier, Iop, Foggernaut, Huppermage, Pandawa, Masqueraider, Sram, Cra, Sadida and Xelor. They are sorted by subject, the simplest first."),
          b("« Battre un Féca », « Battre un Iop »... te montrent comment ces joueurs battent une classe, même quand elle n'a pas encore son propre guide.", "\"Beating Feca\", \"Beating Iop\"... show how these players beat a class, even when it has no guide of its own yet."),
          b("Chaque conseil cite le joueur et mène à la vidéo de Tetrapleg-Hic dont il vient.", "Each tip names the player and links to the Tetrapleg-Hic video it comes from."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : plus simple à parcourir", "Dofus: easier to get around"),
    summary: b("Une série de petites améliorations dans La Forge, au Poutch et sur l'accueil Dofus.", "A round of small improvements in La Forge, on the Poutch and on the Dofus home page."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("« Tester au Poutch » essaie ton build tel quel : il n'est ajouté à Mes builds que si tu touches Enregistrer. Sur téléphone, les deux boutons sont maintenant côte à côte, en haut.", "\"Test on the Poutch\" tries your build as it is: it only joins My builds when you touch Save. On a phone, both buttons now sit side by side at the top."),
          b("L'accueil Dofus mène directement au Poutch, à la galerie, à tes builds et au test « Quelle classe jouer ? ».", "The Dofus home page leads straight to the Poutch, the gallery, your builds and the \"Which class to play?\" test."),
          b("En combat, ton icône se repère mieux en haut de l'écran, et un personnage placé devant ta cible devient transparent quand tu vises.", "In a fight, your icon stands out more at the top of the screen, and a fighter in front of your target turns see-through while you aim."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : le Kolizéum en équipe, 2v2 et 3v3", "Dofus: the Kolizeum in teams, 2v2 and 3v3"),
    summary: b("Compose ton équipe et celle d'en face : l'ordinateur joue tes coéquipiers et tes adversaires.", "Build your team and the one across: the computer plays your teammates and your opponents."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Au Poutch, choisis Kolizéum 2v2 ou 3v3, puis la classe et le stuff de chaque combattant.", "On the Poutch, choose Kolizeum 2v2 or 3v3, then the class and gear of every fighter."),
          b("Tes coéquipiers attaquent, soignent, protègent et invoquent à leur tour. Tes boosts et tes soins marchent aussi sur eux.", "Your teammates attack, heal, protect and summon on their own turn. Your boosts and heals work on them too."),
          b("La vie de chacun reste visible en haut de l'écran. Touche-la pour voir le détail de tous les combattants.", "Everyone's life stays in sight at the top of the screen. Touch it to see every fighter in detail."),
          b("Les combats en équipe se jouent pour l'instant sur les arènes de duel.", "Team fights are played on the duel arenas for now."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("LoL : Quel rôle et quel champion jouer ?", "LoL: Which role and champion should I play?"),
    summary: b("Un test de 14 questions qui trouve ton rôle, puis ton champion dans ce rôle, et te dit d'où vient chaque chiffre.", "A 14-question test that finds your role, then your champion in that role, and tells you where each number comes from."),
    groups: [
      {
        title: b("League of Legends", "League of Legends"),
        items: [
          b("Nouvelle page « Quel champion jouer ? » (menu Apprendre) : on cumule ton rôle (Haut, Jungle, Milieu, Bas, Support) et ton champion, avec un plan B dans un autre rôle.", "New “Which champion should I play?” page (Learn menu): it combines your role (Top, Jungle, Mid, Bot, Support) and your champion, with a plan B in another role."),
          b("Chaque point est étiqueté : « Riot » (difficulté, type de dégâts, solidité publiés par Riot), « mesuré » (victoires dans nos parties classées) ou « estimé » (lecture de 1DIFF).", "Every point is tagged: “Riot” (difficulty, damage type and toughness published by Riot), “measured” (wins in our ranked games) or “estimate” (1DIFF's reading)."),
          b("Un comparateur permet de choisir jusqu'à 4 champions et de régler le poids de chaque critère.", "A comparator lets you pick up to 4 champions and set the weight of each criterion."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : pièges, soins et boucliers au Kolizéum", "Dofus: traps, heals and shields in the Kolizeum"),
    summary: b("L'entraînement 1v1 joue maintenant presque tous les sorts du jeu, et l'ordinateur sait s'en servir.", "The 1v1 training now plays almost every spell of the game, and the computer knows how to use them."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Pose tes pièges et tes glyphes : ils restent au sol et se déclenchent quand un combattant y passe. Ceux de ton adversaire restent cachés, comme en jeu.", "Lay your traps and glyphs: they stay on the ground and go off when a fighter steps there. Your opponent's traps stay hidden, as in the game."),
          b("Soigne-toi, protège-toi d'un bouclier, empoisonne ton adversaire, retire-lui des PA et des PM : tout se voit au-dessus des têtes et dans le journal.", "Heal, shield yourself, poison your opponent, take AP and MP away: everything shows over the fighters and in the log."),
          b("Le tacle compte : les cases jaunes te montrent ce que coûte un déplacement au contact d'un ennemi.", "Tackling counts: yellow cells show what it costs to walk away from an enemy beside you."),
          b("Dégâts, soins et tacle restent provisoires tant que nous ne les avons pas vérifiés en jeu.", "Damage, heals and tackling stay provisional until we have checked them in the game."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("WoW et WoW Forever : Quelle classe jouer ?", "WoW and WoW Forever: Which class should I play?"),
    summary: b("20 questions pour trouver ta spé, avec un plan B d'une autre classe, sur WoW et sur WoW Forever.", "20 questions to find your spec, with a plan B from another class, on WoW and on WoW Forever."),
    groups: [
      {
        title: b("World of Warcraft", "World of Warcraft"),
        items: [
          b("Un test de 20 questions te dit quelle spé te va en Mythique+ ou en PvP, pourquoi, et quelle alternative essayer dans une autre classe.", "A 20-question test tells you which spec suits you in Mythic+ or PvP, why, and which alternative to try in another class."),
          b("Les notes viennent de 5 tier lists datées et versionnées (étiquette « avis ») et de nos estimations (étiquette « estimé »). Tu peux comparer des spés et régler ce qui compte pour toi.", "Scores come from 5 dated, versioned tier lists (“opinion” label) and our estimates (“estimate” label). You can compare specs and tune what matters to you."),
          b("WoW Forever a son propre test, sur ses 27 spés : raid et PvP, d'après les tier lists lues (peu nombreuses, le jeu vient de sortir).", "WoW Forever has its own test, on its 27 specs: raid and PvP, from the tier lists read (few, as the game has just launched)."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : entraîne-toi au Kolizéum 1v1", "Dofus: train for the Kolizeum in 1v1"),
    summary: b("Le Poutch a maintenant un adversaire : il bouge, se renforce, invoque et riposte.", "The Poutch now has an opponent: it moves, boosts itself, summons and hits back."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Au Poutch, le bouton Mode ouvre le choix : la cible fixe, ou un combat de Kolizéum 1v1 contre l'ordinateur.", "On the Poutch, the Mode button opens the choice: the training dummy, or a Kolizeum 1v1 against the computer."),
          b("Choisis ta classe et ton build, ceux de ton adversaire (ou au hasard), l'une des dix arènes, et le niveau de l'ordinateur : Tranquille, Solide ou Redoutable.", "Pick your class and build, your opponent's (or a random one), one of the ten arenas, and how well the computer plays: Gentle, Solid or Fierce."),
          b("L'ordinateur joue ses dégâts, ses boosts, ses sorts de déplacement et ses invocations. Tu diriges les tiennes toi-même.", "The computer plays its damage, boosts, movement spells and summons. You lead your own summons yourself."),
          b("À la fin : tes dégâts par tour, ton plus gros coup et le journal complet du combat. Les dégâts restent provisoires.", "At the end: your damage per turn, your biggest hit and the full log of the fight. Damage is still provisional."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : Quelle classe jouer ?", "Dofus: Which class should I play?"),
    summary: b("20 questions pour trouver ta classe, son plan B et la façon de la jouer.", "20 questions to find your class, its plan B and the way to play it."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Un test de 20 questions te dit quelle classe te va, pourquoi, quels risques elle a et comment l'essayer dans La Forge ou au Poutch.", "A 20-question test tells you which class suits you, why, what the risks are and how to try it in The Forge or the Poutch."),
          b("Chaque point est étiqueté « avis » (tier lists publiées, avec leur date et leur version) ou « estimé » (notre lecture). Tu peux comparer des classes et régler ce qui compte pour toi.", "Every point is labelled “opinion” (published tier lists, with date and version) or “estimate” (our reading). You can compare classes and tune what matters to you."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : le Poutch en pleine page", "Dofus: the Poutch over the whole page"),
    summary: b("Une vraie arène, des sorts animés et du son, sur ordinateur comme sur téléphone.", "A real arena, animated spells and sound, on a computer and on a phone."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Le combat remplit tout l'écran : gradins, torches, blocs de pierre, et des personnages à la taille des cases.", "The fight fills the screen: stands, torches, stone blocks, and characters sized to the cells."),
          b("Chaque élément a son effet : le feu monte, la terre éclate, l'eau retombe, l'air tourbillonne. Un bouton coupe les sons.", "Each element has its own effect: fire rises, earth shatters, water falls, air swirls. One button mutes the sounds."),
          b("Sur téléphone, joue debout ou couché : la première touche montre l'effet du sort, la seconde le lance. Pince pour zoomer.", "On a phone, play upright or on its side: the first tap shows what the spell does, the second casts it. Pinch to zoom."),
          b("Tes dégâts s'affichent tour par tour, à côté du journal de combat.", "Your damage shows turn by turn, next to the combat log."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : La Forge plus claire à lire", "Dofus: The Forge, easier to read"),
    summary: b("Tes objectifs écrits en clair, ton build nommé et enregistré en deux touches.", "Your goals in plain words, your build named and saved in two taps."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Sur téléphone, le nom du build, « Enregistrer » et « Relancer » sont juste sous les six chiffres. Sans nom, le build prend celui de ta classe et de ton élément.", "On a phone, the build name, “Save” and “Run again” sit right under the six figures. With no name, the build takes your class and element."),
          b("Dans « Affiner », chaque objectif se lit « Au moins » ou « Le plus possible », avec son importance écrite dessous.", "When you refine, each goal reads “At least” or “Highest possible”, with its importance written below."),
          b("Les PA et PM ajoutés par un Dofus se voient à part : « 12 + 1 en combat ».", "The AP and MP a Dofus adds stand apart: “12 + 1 in combat”."),
          b("La légende montre chaque couleur de Dracorune de ton build, et un objet exclu laisse un message à sa place.", "The legend shows each dracorune colour in your build, and an excluded item leaves a message in its place."),
          b("Changer de classe repart sur une page nette, avec les objets que tu gardes.", "Changing class starts afresh, with the items you keep."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : La Forge trouve de meilleurs builds", "Dofus: The Forge finds better builds"),
    summary: b("Des builds que tu peux vraiment porter, plus solides et plus réguliers d'une recherche à l'autre.", "Builds you can really wear, sturdier and steadier from one search to the next."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("La Forge respecte la règle des trophées limités à un seul bonus de panoplie, et lit les conditions de caractéristiques sur tout ton équipement.", "The Forge follows the rule of the trophies that allow a single set bonus, and reads characteristic conditions on your whole gear."),
          b("La recherche explore plus loin : deux recherches identiques donnent maintenant des builds de valeur très proche.", "The search looks further: two identical searches now give builds of very close worth."),
          b("Demander les PA ou les PM au plus haut compte vraiment.", "Asking for AP or MP as high as possible now truly counts."),
          b("Le style Dégâts garde plus de vie et tape plus fort, et les styles Mobile et Dégâts visent au moins 3 de portée.", "The Damage style keeps more life and hits harder, and the Mobile and Damage styles aim for at least 3 range."),
          b("Les 40 builds 1DIFF de la galerie sont recomposés avec ces règles.", "The 40 1DIFF builds of the gallery are made again with these rules."),
        ],
      },
    ],
  },
  {
    date: "2026-12-28",
    title: b("Dofus : le Bellaphone au complet", "Dofus: the complete Bellaphone"),
    summary: b("Ses six sorts de lignée et ses sorts de Bellaura se testent au Poutch.", "Its six lineage spells and its Bellaura spells can be tried at the Poutch."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Les six sorts de lignée rejoignent le Bellaphone, dans l'encyclopédie et au Poutch.", "The six lineage spells join the Bellaphone, in the encyclopedia and at the Poutch."),
          b("Tertre Enseveli, Ziggourat, Jusant, Pyrolyse, Trombe Marine et Barkhane affichent leurs dégâts, avec la Bellaura à sa taille de base.", "Buried Mound, Ziggurat, Ebb Tide, Pyrolysis, Waterspout and Barchan show their damage, with the Bellaura at its base size."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : la Maîtrise d'Arme au Poutch", "Dofus: Weapon Skill at the Poutch"),
    summary: b("Lance Maîtrise d'Arme, puis frappe : ton arme gagne 300 de Puissance pendant 3 tours.", "Cast Weapon Skill, then strike: your weapon gains 300 Power for 3 turns."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Maîtrise d'Arme se lance au Poutch avec toutes les classes, et « Mon meilleur tour » s'en sert quand elle rapporte plus de dégâts.", "Weapon Skill can be cast at the Poutch with every class, and “My best turn” uses it when it deals more damage."),
          b("Boomerang Perfide affiche maintenant ses dégâts.", "Perfidious Boomerang now shows its damage."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : change l'élément de ton arme", "Dofus: change your weapon's element"),
    summary: b("Forgemage ton arme en Terre, Feu, Eau ou Air, puis frappe avec au Poutch.", "Mage your weapon to Earth, Fire, Water or Air, then strike with it at the Poutch."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Dans La Forge, touche ton arme et choisis l'élément de ses dégâts neutres, avec la potion de ton choix.", "In The Forge, tap your weapon and choose the element of its neutral damage, with the potion you like."),
          b("Le Poutch et « Mon meilleur tour » frappent dans cet élément, et la comparaison de builds l'affiche.", "The Poutch and “My best turn” strike in that element, and the build comparison shows it."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : La Forge te guide pas à pas", "Dofus: The Forge guides you step by step"),
    summary: b("Ta classe, ta façon de jouer, un bouton : ton build arrive avec le nom de chaque objet.", "Your class, the way you play, one button: your build comes with the name of every item."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Choisis ton personnage parmi les 20 classes, puis un style et un élément : La Forge fixe les objectifs pour toi.", "Pick your character among the 20 classes, then a style and an element: The Forge sets the goals for you."),
          b("Tu as déjà des objets ? Pose-les, le reste du build se construit autour.", "Already have items? Place them, and the rest of the build is made around them."),
          b("Le résultat se lit d'un coup d'œil : les 16 objets avec leur nom, leur exo et leur Dracorune, et tous tes objectifs.", "The result reads at a glance: the 16 items with their name, exo and dracorune, and all your goals."),
          b("Sur téléphone, une étape à la fois, et plus rien ne cache la page.", "On a phone, one step at a time, and nothing covers the page any more."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : ton stuff au Poutch en un geste", "Dofus: your gear at the Poutch in one move"),
    summary: b("Colle ta liste d'objets ou choisis un stuff prêt à jouer, et frappe tout de suite.", "Paste your list of items or pick a ready-made gear, and start hitting right away."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Colle les noms de tes objets : ton personnage les porte aussitôt, et tu peux garder le tout dans tes builds.", "Paste the names of your items: your character wears them at once, and you can keep it all in your builds."),
          b("Terre, Feu, Eau ou Air : un stuff prêt à jouer en une touche.", "Earth, Fire, Water or Air: gear ready to play in one tap."),
          b("La version du jeu utilisée est affichée sous le Poutch.", "The game version in use is shown under the Poutch."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : les arènes de Kolizéum au Poutch", "Dofus: the Kolizeum arenas at the Poutch"),
    summary: b("Entraîne-toi sur les vraies cases du Kolizéum, avec leurs obstacles et leurs lignes de vue.", "Train on the real cells of the Kolizeum, with their obstacles and lines of sight."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Au Poutch, choisis une arène de Kolizéum en duel : chacun commence à sa place de départ.", "At the Poutch, pick a Kolizeum duel arena: each side begins on its starting cell."),
          b("Les obstacles cachent la vue et arrêtent les poussées, comme en combat. Le meilleur tour en tient compte aussi.", "Obstacles hide the view and stop pushes, as in a fight. The best turn takes them into account too."),
          b("Sur téléphone, la carte s'agrandit et se déplace au doigt, ou s'affiche en entier.", "On a phone, the map gets bigger and moves with your finger, or shows in full."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : tes coéquipiers au Suivi Kolizéum, le nom des sorts au Poutch", "Dofus: your teammates in the Kolizeum tracker, spell names at the Poutch"),
    summary: b("Note la classe de tes coéquipiers en 2v2 et 3v3, et lis chaque sort d'un coup d'œil.", "Note your teammates' classes in 2v2 and 3v3, and read every spell at a glance."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Suivi Kolizéum : ajoute un coéquipier en 2v2, deux en 3v3, et découvre avec qui tu gagnes le plus.", "Kolizeum tracker: add one teammate in 2v2, two in 3v3, and see who you win with the most."),
          b("Le nom de chaque sort se lit d'un coup d'œil, pour ta classe, les sorts communs et tes invocations.", "Each spell's name is there at a glance, for your class, the common spells and your summons."),
          b("Sur téléphone, tes PA, tes PM et « Finir le tour » restent toujours à portée de pouce.", "On a phone, your AP, your MP and \"End turn\" always stay within reach."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : l'atelier de craft", "Dofus: the craft workshop"),
    summary: b(
      "Choisis un build : l'atelier réunit toutes les ressources à trouver, et tu notes ce que tu as déjà.",
      "Pick a build: the workshop adds up every resource to find, and you note what you already have.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Toutes les ressources d'un build en une seule liste, rangées par type, avec les objets qui les demandent.", "Every resource of a build in one list, sorted by type, with the items that ask for them."),
          b("Note ce que tu as : l'atelier te dit ce qu'il manque, et garde tes quantités avec le build.", "Note what you have: the workshop tells you what is missing, and keeps your quantities with the build."),
          b("Copie la liste de ce qu'il te manque en un geste, pour l'hôtel des ventes ou tes amis.", "Copy the list of what you are missing in one tap, for the auction house or your friends."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : le Poutch et La Forge plus simples sur téléphone", "Dofus: the Poutch and The Forge, easier on a phone"),
    summary: b(
      "Change de classe d'un geste au Poutch, repère tes sorts par type, et place tes points de caractéristiques sans calculer.",
      "Switch class in one tap at the Poutch, spot your spells by type, and place your characteristic points without doing the maths.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Poutch : la classe se change en haut de la grille, avec le nom de chaque classe sous son icône.", "Poutch: change class right above the board, with the name of each class under its icon."),
          b("Poutch : attaques, boosts, déplacements, pièges et invocations ont chacun leur signe, sur les boutons et sur les sorts.", "Poutch: attacks, boosts, moves, traps and summons each have their own sign, on the buttons and on the spells."),
          b("La Forge : points restants, coût du point suivant et bouton « Max » pour chaque caractéristique.", "The Forge: points left, cost of the next point and a \"Max\" button for each characteristic."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : trouve ton meilleur tour", "Dofus: find your best turn"),
    summary: b(
      "Le Poutch te dit quels sorts lancer, et dans quel ordre, pour faire le plus de dégâts avec ton stuff.",
      "The Poutch tells you which spells to cast, and in which order, to deal the most damage with your gear.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b(
            "Tes boosts, ton arme, tes PA et les limites de lancer sont pris en compte. Il peut aussi te proposer où te placer d'abord.",
            "Your boosts, your weapon, your AP and the cast limits are taken into account. It can also tell you where to stand first.",
          ),
          b(
            "Un bouton joue le tour sous tes yeux, sort par sort. Les dégâts restent provisoires.",
            "One button plays the turn in front of you, spell by spell. Damage is still provisional.",
          ),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : tes invocations se battent au Poutch", "Dofus: your summons fight in the Poutch"),
    summary: b(
      "Pose tes invocations sur la grille, déplace-les et lance leurs sorts, tour après tour.",
      "Put your summons on the grid, move them and cast their spells, turn after turn.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b(
            "Tofu, Poupées, Tourelles, Bombes, Doubles : chaque invocation a ses PV, ses PA, ses PM et ses sorts, calculés avec les caractéristiques de ton stuff. Les dégâts restent provisoires.",
            "Tofu, Dolls, Turrets, Bombs, Doubles: each summon has its own health, AP, MP and spells, worked out from the stats of your gear. Damage is still provisional.",
          ),
          b(
            "Ta limite d'invocations est respectée. Tes boosts, tes échanges de place et tes pièges marchent aussi avec elles.",
            "Your summon limit applies. Your boosts, place swaps and traps work with them too.",
          ),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : pose tes pièges au Poutch", "Dofus: lay your traps in the Poutch"),
    summary: b(
      "Construis un réseau de pièges, pousse le Poutch dedans et regarde la chaîne se déclencher.",
      "Build a network of traps, push the Poutch into it and watch the chain go off.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b(
            "Les pièges sont numérotés dans l'ordre de pose. Le total de la chaîne et la case d'arrivée s'affichent avant de lancer.",
            "Traps are numbered in the order you lay them. The total of the chain and the landing cell show before you cast.",
          ),
          b(
            "Le journal détaille chaque piège déclenché : dégâts, déplacement, PM retirés. La Puissance et les Dommages Pièges du stuff comptent.",
            "The combat log details every trap set off: damage, moves, MP taken. Trap Power and Trap Damage from your gear count.",
          ),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : le Poutch bouge", "Dofus: the Poutch moves"),
    summary: b(
      "Pousse, attire, échange de place, saute ou porte le Poutch, et lance tes boosts avant de frapper.",
      "Push, pull, swap places, jump or carry the Poutch, and cast your boosts before you strike.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b(
            "La case d'arrivée s'affiche avant de lancer. Contre un obstacle ou le bord, la poussée fait des dommages, encore provisoires.",
            "The landing cell shows before you cast. Against an obstacle or the edge, a push deals damage, still provisional.",
          ),
          b(
            "Les sorts se rangent en attaques, boosts et déplacements. Les boosts restent affichés avec leur durée.",
            "Spells are sorted into attacks, boosts and moves. Boosts stay on screen with their duration.",
          ),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : La Forge, un seul écran pour créer ton stuff", "Dofus: The Forge, one screen to make your gear"),
    summary: b(
      "Le constructeur et La Forge ne font plus qu'un. Pose les objets que tu veux, donne tes objectifs, et La Forge complète le reste autour.",
      "The planner and The Forge are now one. Place the items you want, set your goals, and The Forge completes the rest around them.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b(
            "Un cadenas garde tes objets. Parcours jusqu'à 10 propositions sur ton personnage, garde ce qui te plaît et relance.",
            "A padlock keeps your items. Browse up to 10 proposals on your character, keep what you like and search again.",
          ),
          b(
            "Exos, runes de transcendance et Dracorunes entrent dans le calcul. Tu choisis ce que La Forge a le droit d'utiliser.",
            "Exos, transcendence runes and dracorunes are part of the maths. You choose what The Forge may use.",
          ),
          b(
            "Les passifs des Dofus et des objets légendaires comptent dans les totaux, avec le nombre de cumuls que tu veux.",
            "Passives of Dofus and legendary items count in the totals, with as many stacks as you want.",
          ),
          b(
            "Touche un objet pour voir ce que chaque rune change, ligne par ligne.",
            "Tap an item to see what each rune changes, line by line.",
          ),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : trouve les builds de ton mode de jeu", "Dofus: find builds for your play mode"),
    summary: b(
      "Mono, bi ou multi-élément, invocations, retrait, poussée, tank : chaque build affiche son mode, et tu filtres la galerie et tes builds.",
      "Single, two or multi-element, summons, removal, pushback, tank: every build shows its mode, and you can filter the gallery and your own builds.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b(
            "Les éléments sont lus dans les statistiques du build. Tu peux les corriger et choisir ton style depuis la fiche.",
            "Elements are read from the build's stats. You can correct them and pick your style on the sheet.",
          ),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : trouve ton objet, teste, compare", "Dofus: find your item, test it, compare"),
    summary: b(
      "Le constructeur montre tous les objets du niveau 1 à 200 et les filtre par niveau et par caractéristique. Deux builds se comparent côte à côte.",
      "The builder shows every item from level 1 to 200 and filters them by level and stat. Two builds can be compared side by side.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b(
            "Recherche d'équipement refaite : tranche de niveaux, type, caractéristiques primaires et secondaires à cumuler, tri par la statistique de ton choix.",
            "New item search: level range, type, primary and secondary stats to combine, sorted by the stat you choose.",
          ),
          b("Les prysmaradites rejoignent le constructeur et l'encyclopédie.", "Prysmaradites join the builder and the encyclopedia."),
          b(
            "« Tester au Poutch » est juste sous ton personnage : tu arrives avec ton build, une attaque déjà choisie.",
            "\"Test on the dummy\" sits right under your character: you arrive with your build and an attack already picked.",
          ),
          b(
            "Nouvelle page « Comparer deux builds » : chaque statistique, la forgemagie exotique et les objets qui changent.",
            "New \"Compare two builds\" page: every stat, exotic magecraft and the items that change.",
          ),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : frappe avec ton arme au Poutch", "Dofus: strike with your weapon on the training dummy"),
    summary: b(
      "L'arme de ton build devient une attaque du Poutch, avec ses dégâts, son coût, sa portée et sa zone.",
      "The weapon of your build is now an attack on the training dummy, with its damage, cost, range and area.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b(
            "Ton arme est à côté de tes sorts : touche-la, puis une case à portée ou le Poutch.",
            "Your weapon sits next to your spells: tap it, then a cell in range or the dummy.",
          ),
          b(
            "Coups critiques, limite par tour et dommages d'arme de ton équipement sont pris en compte, et chaque coup est dans le journal de combat. Les dégâts restent provisoires.",
            "Critical hits, limit per turn and the weapon damage of your gear all count, and every strike is in the fight journal. Damage is still provisional.",
          ),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : une icône pour chaque statistique", "Dofus: an icon for every stat"),
    summary: b(
      "PA, PM, portée, éléments, résistances, dommages, retrait : chaque statistique a son icône, dessinée par 1DIFF.",
      "AP, MP, range, elements, resistances, damage, removal: every stat has its own icon, drawn by 1DIFF.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b(
            "Tu lis un objet d'un coup d'œil : un éclat pour les dommages, un bouclier pour les résistances, un moins rouge pour le retrait.",
            "Read an item at a glance: a burst for damage, a shield for resistances, a red minus for removal.",
          ),
          b(
            "Les icônes sont sur ta fiche, les objets, les exos, La Forge, le Poutch, la galerie et l'encyclopédie.",
            "The icons are on your sheet, the items, the exos, The Forge, the training dummy, the gallery and the encyclopedia.",
          ),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : les 20 classes ont leur personnage", "Dofus: all 20 classes have their own character"),
    summary: b(
      "Chaque classe a son propre personnage, homme et femme, dessiné par 1DIFF, sur ta fiche et au Poutch.",
      "Each class has its own character, male and female, drawn by 1DIFF, on your sheet and on the training dummy.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Coiffe, bouclier, familier ou monture se posent sur lui, et sa cape prend les couleurs de la tienne.", "The hat, the shield, the pet or the mount are laid on it, and its cape takes the colours of yours."),
          b("Sans équipement, il montre le signe de sa classe : cartes, bombe, horloge, portail...", "With no gear, it shows the sign of its class: cards, bomb, clock, portal..."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : un journal de combat au Poutch", "Dofus: a combat log on the training dummy"),
    summary: b(
      "Lance tes sorts où tu veux sur la grille et retrouve chaque action et chaque dégât dans le journal, juste en dessous.",
      "Cast your spells anywhere on the board and find every action and every hit in the log, right below.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Touche n'importe quelle case à portée pour y lancer le sort : la zone et les dégâts prévus se voient avant de lancer.", "Tap any cell in range to cast there: the area and the expected damage show before you cast."),
          b("Les dégâts s'affichent en grand sur la grille à chaque coup (chiffres provisoires).", "Damage shows in large figures on the board with every hit (provisional numbers)."),
          b("Déplacements, sorts, bonus et total de chaque tour sont inscrits dans le journal, et la dernière action s'annule d'une touche.", "Moves, spells, bonuses and the total of each turn are written in the log, and one tap undoes the last action."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Ton nom reste discret", "Your name stays discreet"),
    summary: b(
      "Les classements, tournois et salles affichent ton pseudo, ou un nom neutre si tu n'en as pas choisi.",
      "Rankings, tournaments and rooms show your pseudo, or a neutral name if you have not picked one.",
    ),
    groups: [
      {
        title: b("Compte", "Account"),
        items: [
          b("Choisis ton pseudo dans Mon compte : c'est lui que les autres joueurs voient.", "Pick your pseudo in My account: it is what other players see."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : les exos sur ta fiche personnage", "Dofus: exos on your character sheet"),
    summary: b("Ajoute un exo PA, PM ou PO à tes objets et vois tout de suite l'effet.", "Add an AP, MP or range exo to your items and see the effect at once."),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Exos PA, PM et PO à poser sur les objets de ta fiche, comptés dans tes statistiques et au Poutch.", "AP, MP and range exos you can put on your sheet's items, counted in your stats and on the dummy."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : le Poutch accueille les 20 classes", "Dofus: the training dummy welcomes all 20 classes"),
    summary: b(
      "Ton personnage entre sur la grille avec son équipement, lance ses sorts et voit ses dégâts sur la cible (chiffres provisoires).",
      "Your character steps on the board in its gear, casts its spells and sees the damage on the target (provisional numbers).",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Les sorts de chaque classe avec leur icône, les sorts communs et les bonus de Puissance, de Portée ou de Dommages.", "Each class's spells with their icon, the common spells, and Power, Range or Damage bonuses."),
          b("Portée, ligne de vue, zones, limites de lancer et tours de relance.", "Range, line of sight, areas, cast limits and cooldowns."),
          b("Rejoue le même tour avec un autre build pour comparer deux équipements.", "Play the same turn again with another build to compare two gear sets."),
          b("Un bouton « Tester au Poutch » sur ta fiche personnage.", "A \"Test on the dummy\" button on your character sheet."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Dofus : ta fiche personnage, avec ton équipement sur lui", "Dofus: your character sheet, wearing your gear"),
    summary: b(
      "Le constructeur montre ton personnage en grand, aux couleurs de ta classe, avec les objets de ton build.",
      "The builder shows your character in full, in your class colours, wearing the items of your build.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Touche un emplacement autour du personnage pour changer un objet ; choisis un homme ou une femme.", "Tap a place around the character to change an item; pick a male or a female one."),
          b("Attaque et résistance de chaque élément sur une seule ligne.", "Attack and resistance of each element on a single line."),
          b("Les effets de combat de tes Dofus et de tes objets légendaires, écrits en clair.", "The fight effects of your Dofus and legendary items, spelled out."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Nouveau : les patchs de WoW et de WoW Forever", "New: WoW and WoW Forever patches"),
    summary: b(
      "Les notes officielles de Blizzard, triées par classe et par spécialisation : hausses, baisses, ajustements et correctifs.",
      "Blizzard's official notes, sorted by class and specialization: buffs, nerfs, adjustments and fixes.",
    ),
    groups: [
      {
        title: b("WoW et WoW Forever", "WoW and WoW Forever"),
        items: [
          b("Une page « Notes de patch » dans le menu Apprendre de chaque jeu, avec ses propres publications (WoW et WoW Forever sont deux jeux distincts).", "A \"Patch notes\" page in each game's Learn menu, with its own posts (WoW and WoW Forever are two separate games)."),
          b("Chaque jour est trié par classe et par spécialisation, avec l'icône : ▲ renforcé, ▼ affaibli, ● changement, ✓ correctif. Le texte reste celui de Blizzard, avec le lien vers la publication officielle.", "Each day is sorted by class and specialization, with the icon: ▲ buffed, ▼ nerfed, ● changed, ✓ fix. The wording is Blizzard's own, with the link to the official post."),
        ],
      },
    ],
  },
  {
    date: "2026-12-27",
    title: b("Nouveau : La Forge, pour trouver ton stuff Dofus PvP", "New: The Forge, to find your Dofus PvP build"),
    summary: b(
      "Donne tes objectifs (PA, PM, résistances, dégâts) et l'outil te propose les 10 meilleurs équipements.",
      "State your goals (AP, MP, resistances, damage) and the tool offers the 10 best gear sets.",
    ),
    groups: [
      {
        title: b("Dofus", "Dofus"),
        items: [
          b("Objectifs obligatoires ou à maximiser, avec des modèles Mobile, Tank et Dégâts.", "Required or maximised goals, with Mobile, Tank and Damage templates."),
          b("Garde un objet d'une recherche à l'autre, ou bannis celui que tu ne veux pas.", "Keep an item from one search to the next, or ban the ones you don't want."),
          b("Nouvelle galerie de builds : des builds composés par 1DIFF, et les tiens si tu choisis de les publier (retrait possible à tout moment).", "New build gallery: builds composed by 1DIFF, and yours if you choose to publish them (withdraw any time)."),
          b("Les fiches de classe montrent les dégâts de base de chaque sort, niveau par niveau ; quand les dégâts dépendent d'un état, du hasard ou d'une invocation, la fiche le dit.", "Class pages show each spell's base damage, rank by rank; when damage depends on a state, on luck or on a summon, the page says so."),
          b("Ouvre un résultat dans le constructeur ou enregistre-le dans tes builds.", "Open a result in the builder or save it to your builds."),
        ],
      },
    ],
  },
  {
    date: "2026-12-26",
    title: b("Nouveau : Dofus PvP, en avant-première pour les comptes", "New: Dofus PvP, a preview for signed-in players"),
    summary: b(
      "Compose tes builds, suis tes combats Kolizéum et parcours l'encyclopédie, dans un espace réservé aux comptes.",
      "Build your gear, track your Kolizéum fights and browse the encyclopedia, in a space for signed-in players.",
    ),
    groups: [
      {
        title: b("Dofus PvP", "Dofus PvP"),
        items: [
          b("Constructeur de build : 17 emplacements, totaux, bonus de panoplie, partage par lien.", "Build maker: 17 slots, totals, set bonuses, share by link."),
          b("Suivi de combats Kolizéum en deux touches, avec tes statistiques et ta cote.", "Kolizéum fight tracker in two taps, with your stats and rating."),
          b("Encyclopédie : objets, panoplies, classes et leurs sorts. Vidéos de créateurs PvP.", "Encyclopedia: items, sets, classes and their spells. PvP creator videos."),
          b("Site non officiel, sans lien avec Ankama ; données de dofusdude et DofusDB.", "Unofficial site, not affiliated with Ankama; data from dofusdude and DofusDB."),
        ],
      },
    ],
  },
  {
    date: "2026-12-26",
    title: b("Pokémon Champions : chaque onglet du profil a ses propres chiffres", "Pokémon Champions: each profile tab has its own figures"),
    summary: b(
      "Classé, Entraînement et 1DIFF ont chacun leurs statistiques, des chiffres plus compacts sur téléphone.",
      "Ranked, Training and 1DIFF each have their own statistics, more compact on a phone.",
    ),
    groups: [
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("« Mon profil » : les statistiques, l'historique et les conseils suivent l'onglet choisi (Classé, Entraînement, 1DIFF). Les duels contre d'autres joueurs s'appellent maintenant « 1DIFF ».", "\"My profile\": statistics, history and tips follow the chosen tab (Ranked, Training, 1DIFF). Duels against other players are now called \"1DIFF\"."),
          b("Les chiffres se rangent deux par ligne sur téléphone, et la case Solo n'apparaît que si tu as joué en solo.", "Figures sit two per row on a phone, and the Solo box only appears if you played solo."),
        ],
      },
    ],
  },
  {
    date: "2026-12-26",
    title: b("Pokémon Champions : pages plus lisibles sur téléphone", "Pokémon Champions: easier to read on a phone"),
    summary: b(
      "Noms de tournois en entier, tableau des vitesses qui tient à l'écran, taux de victoire seulement quand l'échantillon compte.",
      "Full tournament names, a Speed table that fits the screen, win rates only when the sample is big enough.",
    ),
    groups: [
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("Tournois : le nom s'affiche en entier, la date et le nombre de joueurs passent dessous.", "Tournaments: the name shows in full, with the date and player count underneath."),
          b("Vitesses : les quatre colonnes tiennent sur l'écran du téléphone.", "Speeds: the four columns fit a phone screen."),
          b("Méta et Équipes de référence : les 15 premiers Pokémon et les 12 premières équipes, le reste en un bouton « Voir plus » (les pages faisaient 10 000 et 17 000 px sur téléphone).", "Meta and Reference teams: the first 15 Pokémon and 12 teams, the rest behind a \"Show more\" button (the pages were 10,000 and 17,000 px long on a phone)."),
          b("Version anglaise : le fil d'Ariane des pages Pokémon n'affiche plus de mots français (Joueur, Combat…).", "English version: the Pokémon breadcrumb no longer shows French words (Joueur, Combat…)."),
          b("Méta : sous 5 parties, on affiche le nombre de parties au lieu d'un taux de victoire trompeur. L'accueil décrit la vraie source (tournois) et parle de « Combattre ».", "Meta: under 5 games, the game count replaces a misleading win rate. The home page names the real source (tournaments) and says \"Battle\"."),
        ],
      },
    ],
  },
  {
    date: "2026-12-26",
    title: b("Pokémon Champions : gère tes équipes depuis ton profil", "Pokémon Champions: manage your teams from your profile"),
    summary: b(
      "Renomme, copie ou supprime une équipe depuis « Mon profil », et retrouve ton équipe dans chaque duel.",
      "Rename, copy or delete a team from \"My profile\", and see your team on every duel.",
    ),
    groups: [
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("« Mon profil » : renommer, copier l'export, modifier ou supprimer une équipe (suppression en deux touches).", "\"My profile\": rename, copy the export, edit or delete a team (deleting takes two taps)."),
          b("Les duels enregistrent l'équipe utilisée : ils comptent dans le bilan de l'équipe.", "Duels now record the team used, so they count in that team's record."),
          b("Noms plus clairs : « Calculateur de dégâts » et « Combattre ».", "Clearer names: \"Damage calculator\" and \"Battle\"."),
        ],
      },
    ],
  },
  {
    date: "2026-12-26",
    title: b("Pokémon Champions : ton profil avec toutes tes équipes", "Pokémon Champions: your profile with all your teams"),
    summary: b(
      "Toutes tes équipes avec leurs victoires et défaites par saison, et le classé, l'entraînement et les duels bien séparés.",
      "All your teams with their wins and losses by season, with ranked, training and duels kept apart.",
    ),
    groups: [
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("« Mon profil » : trois onglets (Classé, Entraînement, Duels) et, pour chaque équipe, son bilan cette saison, au total et saison par saison. Les saisons suivent les vraies dates du jeu.", "\"My profile\": three tabs (Ranked, Training, Duels) and, for each team, its record this season, overall and season by season. Seasons follow the game's real dates."),
        ],
      },
    ],
  },
  {
    date: "2026-12-25",
    title: b("Pokémon Champions : note tes parties en un geste", "Pokémon Champions: log your games in one tap"),
    summary: b(
      "Choisis ton équipe, touche Victoire ou Défaite : le bilan de chaque équipe s'affiche par saison et au total.",
      "Pick your team, tap Win or Loss: each team's record shows by season and overall.",
    ),
    groups: [
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("« Mes résultats » : une saisie rapide avec ton équipe enregistrée, et le bilan de chaque équipe cette saison, au total et saison par saison.", "\"My results\": a quick entry with your saved team, and each team's record this season, overall and season by season."),
        ],
      },
    ],
  },
  {
    date: "2026-12-25",
    title: b("Pokémon Champions : tes équipes sur ton compte", "Pokémon Champions: your teams on your account"),
    summary: b(
      "Tes équipes et ton journal de combats te suivent du téléphone au PC quand tu es connecté.",
      "Your teams and battle log follow you from phone to PC when you are signed in.",
    ),
    groups: [
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("Les équipes du constructeur et « Mes résultats » sont gardés sur ton compte 1DIFF. Ce que tu as déjà dans ton navigateur est repris à la connexion, rien n'est perdu.", "Builder teams and \"My results\" are kept on your 1DIFF account. What is already in your browser is picked up when you sign in, nothing is lost."),
          b("Sans compte, tout marche comme avant, dans ton navigateur.", "Without an account, everything works as before, in your browser."),
        ],
      },
    ],
  },
  {
    date: "2026-12-24",
    title: b("Pokémon Champions : guides par style d'équipe", "Pokémon Champions: team style guides"),
    summary: b(
      "Pluie, soleil, Distorsion, équipe équilibrée… un guide par style, avec sa part dans la méta M-D et les conseils des créateurs.",
      "Rain, sun, Trick Room, balance… a guide per style, with its share of the M-D meta and creator tips.",
    ),
    groups: [
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("Nouvelle page « Guides par style » : comment jouer chaque style, ce qui le gêne, comment le battre, les équipes à voir et les conseils de vidéos.", "New \"Style guides\" page: how to play each style, what hurts it, how to beat it, teams to look at and video tips."),
          b("Un style rare en M-D est signalé comme tel. La fiche d'une équipe renvoie vers le guide de son style.", "A style rarely seen in M-D is flagged as such. A team sheet links to its style's guide."),
        ],
      },
    ],
  },
  {
    date: "2026-12-23",
    title: b("Pokémon Champions : plus de conseils, avec la date des vidéos", "Pokémon Champions: more tips, with the video dates"),
    summary: b(
      "Les fiches Pokémon gagnent des conseils de créateurs sur le règlement M-D, datés quand la méta compte.",
      "Pokémon pages gain creator tips on Reg M-D, dated when the meta matters.",
    ),
    groups: [
      {
        title: b("Un même style sur toutes les pages des jeux", "One look across every game page"),
        items: [
          b("Chaque page s'ouvre sur un bandeau : titre, une phrase, et les chiffres clés quand il y en a.", "Every page opens with a band: title, one sentence and key figures when there are some."),
          b("Onglets soulignés, filtres en pastilles (un menu déroulant quand il y a beaucoup de choix), bascule Ladder / Joueurs pro en bouton segmenté, plus de bouton « Afficher ».", "Underlined tabs, chip filters (a dropdown when there are many choices), a segmented Ladder / Pro players switch, no more \"Show\" button."),
          b("Tier list AoE IV : un bloc par palier, lettre en grand, cartes avec taux de victoire ; seul le palier S est mis en avant.", "AoE IV tier list: one block per tier, big letter, cards with win rate; only tier S is highlighted."),
          b("Parcours AoE IV : étapes numérotées, deux conseils visibles puis « Voir les autres » ; fiche de civilisation avec ses meilleurs et pires matchups en barres.", "AoE IV paths: numbered steps, two tips shown then \"See more\"; civilization sheet with best and worst matchups as bars."),
        ],
      },
      {
        title: b("Pages longues, plus rapides à parcourir", "Long pages, quicker to scan"),
        items: [
          b("Les conseils des créateurs (WoW, WoW Forever, Pokémon, M+) sont repliés sur leur titre et leur première ligne, avec un sommaire collant et une recherche par mot ; aucun conseil n'est retiré.", "Creator tips (WoW, WoW Forever, Pokémon, M+) fold on their title and first line, with a sticky contents bar and a word search; no tip is removed."),
          b("Attaques, Pokémon et Objets : 30 lignes puis « Voir les autres », en cartes sur téléphone, filtres collants ; fiche de civilisation AoE IV et pages de progression en sections repliables.", "Moves, Pokémon and items: 30 rows then \"Show the other\", cards on phones, sticky filters; AoE IV civilization pages and progress pages in foldable sections."),
          b("Pronostics : une phrase d'accroche, « Comment ça marche » replié, mises repliées dans les matchs.", "Predictions: one hook sentence, \"How it works\" folded, stakes folded in each match."),
          b("Pokémon : nouvel onglet Mon profil (Mes résultats et Mes équipes), simulateur sans bouton flottant sur le texte.", "Pokémon: new My profile tab (My results and My teams), simulator without a floating button over the text."),
        ],
      },
      {
        title: b("Confort et lisibilité", "Comfort and legibility"),
        items: [
          b("Les liens vidéo, les lignes de classement et la plupart des liens se touchent au pouce (40 px), sans changer la mise en page.", "Video links, ranking rows and most links are easy to tap (40 px), without changing the layout."),
          b("La bande vide sous l'en-tête a disparu sur tablette, le fil d'Ariane tient sur une ligne sur téléphone, le tier list Mythic+ ne déborde plus à 360 px.", "The empty band under the header is gone on tablets, the breadcrumb fits on one line on phones, the Mythic+ tier list no longer overflows at 360 px."),
          b("Éditeur de builds : la barre « Pour enregistrer » ne tient plus qu'une ligne ; Mes parties montre le nom du joueur en entier.", "Build editor: the save bar is now one line; My games shows the full player name."),
          b("Tous les textes font au moins 12 px, les pastilles de type Pokémon et les couleurs du mode jour respectent le contraste AA.", "All text is at least 12 px, Pokémon type pills and the day-mode colours meet AA contrast."),
        ],
      },
      {
        title: b("WoW", "WoW"),
        items: [
          b("Menus WoW et WoW Forever remis en ordre : « Conseils PvP » et « Vidéos » rejoignent Apprendre, « Builds » devient « Builds de raid » et passe dans Méta PvE, et le mot « PvP » remplace « JcJ » partout.", "WoW and WoW Forever menus tidied up: \"PvP tips\" and \"Videos\" join Learn, \"Builds\" becomes \"Raid builds\" and moves to PvE meta, and \"PvP\" replaces \"JcJ\" everywhere."),
          b("WoW Forever : une seule page « Guides PvE et PvP » dans Apprendre, avec les conseils de créateurs ; l'hôtel des ventes s'ouvre en une touche depuis Outils.", "WoW Forever: a single \"PvE and PvP guides\" page in Learn with the creators' tips; the auction house opens in one tap from Tools."),
          b("WoW Forever : les guides Donjons et Or et métiers sont maintenant dans le menu Apprendre, à côté des autres guides.", "WoW Forever: the Dungeons and Gold and professions guides are now in the Learn menu, next to the other guides."),
          b("Builds des meilleurs joueurs : classes et spécialisations en icônes, filtres plus compacts sur téléphone, noms de raids et de saisons en français.", "Top-player builds: classes and specializations as icons, more compact filters on phones, raid and season names in French."),
          b("Fil d'Ariane des pages WoW : « Butin », « Équipement » et « Vidéos » avec leurs accents et leur traduction anglaise.", "WoW page trails: \"Loot\", \"Gear\" and \"Videos\" now carry their proper English and French names."),
          b("Guides de butin : chaque boss de donjon et de raid affiche son illustration, lue dans les données de Blizzard ; sans illustration fournie, rien n'est affiché.", "Loot guides: each dungeon and raid boss shows its picture from Blizzard's game data; with no picture provided, nothing is shown."),
          b("WoW Forever : Onyxia affiche son illustration sur la page des classements de raid, la même que dans WoW ; les boss propres à Forever n'en ont pas encore.", "WoW Forever: Onyxia shows her picture on the raid rankings page, the same as in WoW; Forever-only bosses have none yet."),
        ],
      },
      {
        title: b("WoW Forever", "WoW Forever"),
        items: [
          b("Les classements et la tier list de raid de WoW Forever sont de retour dans le menu Méta : les parses de Warcraft Logs s'affichent (Onyxia pour commencer).", "The WoW Forever raid rankings and raid tier list are back in the Meta menu: Warcraft Logs parses now show (Onyxia first)."),
        ],
      },
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("Plus de sets, de contres et de plans d'équipe tirés de vidéos de décembre 2026 (doubles), avec le lien vers la vidéo.", "More sets, counters and team plans from December 2026 videos (doubles), with a link to the video."),
          b("Les bonus de Regidrago (x1,5) et de Regieleki (x1,3) sont corrigés dans les conseils.", "Regidrago's (x1.5) and Regieleki's (x1.3) boosts are corrected in the tips."),
        ],
      },
    ],
  },
  {
    date: "2026-12-23",
    title: b("Pokémon Champions : méta et équipes remises au règlement M-D", "Pokémon Champions: meta and teams back on Reg M-D"),
    summary: b(
      "La méta suit les tournois M-D récents tant que les stats Smogon sont celles de l'ancien règlement.",
      "The meta follows recent Reg M-D tournaments while Smogon's stats are still from the old regulation.",
    ),
    groups: [
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("Méta et tier list : lues dans les tournois M-D récents au lieu du mois Smogon de l'ancien règlement.", "Meta and tier list: read from recent Reg M-D tournaments instead of Smogon's month of the old regulation."),
          b("Équipes de référence : celles de Victory Road (règlement M-C) sont masquées jusqu'à leur mise à jour.", "Reference teams: Victory Road's (Reg M-C) are hidden until they are updated."),
        ],
      },
    ],
  },
  {
    date: "2026-12-23",
    title: b("Pokémon Champions : ce que disent les créateurs", "Pokémon Champions: what creators say"),
    summary: b(
      "Les fiches Pokémon gagnent des sets, des contres et des plans d'équipe tirés de vidéos du règlement M-D.",
      "Pokémon pages gain sets, counters and team plans taken from Reg M-D videos.",
    ),
    groups: [
      {
        title: b("League of Legends · numéro de patch", "League of Legends · patch number"),
        items: [
          b("Le patch LoL s'affiche comme les joueurs le disent (26.24 et non 16.24), et les conseils de vidéos d'un ancien patch sont signalés « à revérifier ».", "The LoL patch shows as players say it (26.24, not 16.24), and tips from videos on an older patch are flagged \"check again\"."),
        ],
      },
      {
        title: b("Menus plus courts", "Shorter menus"),
        items: [
          b("AoE IV : Apprendre passe à 5 entrées (Vidéos réunit les chaînes et les parties à regarder, l'arbre des technologies est dans l'Encyclopédie, les meilleures parties sont dans Compétition) et Mon profil à 5 (Badges et Historique de classement sont des onglets de Progression).", "AoE IV: Learn drops to 5 entries (Videos merges the channels and the games to watch, the tech tree lives in the Encyclopedia, best games sit in Competition) and My profile to 5 (Badges and Rank history are tabs of Progress)."),
          b("Téléphone : la barre du bas garde 5 places au plus, les autres onglets s'ouvrent derrière « Plus ».", "Phones: the bottom bar keeps five slots at most, other tabs open behind \"More\"."),
          b("Grand écran : un seul sélecteur de jeux, la colonne de gauche ; le bouton « Jeux » reste en dessous.", "Large screens: a single game selector, the left column; the \"Games\" button stays below that width."),
          b("Compétition : les pronostics s'ouvrent déjà filtrés sur le jeu.", "Competition: predictions open already filtered on the game."),
          b("Hôtel des ventes WoW Forever repensé : choix du camp (Alliance, Horde, Neutre), catégories et sous-catégories avec nombre d'objets, tableau triable par prix ou nombre d'offres.", "WoW Forever auction house rebuilt: pick your faction (Alliance, Horde, Neutral), categories and subcategories with item counts, table sortable by price or number of offers."),
          b("WoW Forever : l'hôtel des ventes passe d'Apprendre à un onglet Outils.", "WoW Forever: the auction house moves from Learn to a Tools tab."),
          b("WoW Forever : nouvelle page Équipement (menu Guides) avec 65 conseils de créateurs sur les statistiques, armes, enchantements et bijoux, classe par classe ; filtre Équipement sur les pages Conseils.", "WoW Forever: new Gear page (Guides menu) with 65 creator tips on stats, weapons, enchants and trinkets, class by class; a Gear filter on the Tips pages."),
          b("WoW Forever : PvE et PvP côte à côte (bascule en haut des guides et de la méta), Armurerie dans Outils (personnages et guildes), et Mon profil ne garde que tes favoris.", "WoW Forever: PvE and PvP side by side (a switch at the top of guides and meta), Armory under Tools (characters and guilds), and My profile keeps only your favourites."),
          b("Ce qui n'existe pas encore n'est plus annoncé : plus de lignes grisées dans les menus (Pokémon, LoL, WoW), plus de tuile vide dans l'encyclopédie, plus de niveaux ni de plateformes « en attente » dans Mon compte.", "What does not exist yet is no longer announced: no greyed lines in the menus (Pokémon, LoL, WoW), no empty tile in the encyclopedia, no \"waiting\" levels or platforms in My account."),
          b("Les pages qui attendent une clé ou des données renvoient vers l'accueil du jeu ; elles reviendront quand elles marcheront.", "Pages waiting for a key or data now go back to the game's home; they come back when they work."),
          b("Un onglet qui n'a qu'une page y mène directement.", "A tab with a single page goes straight to it."),
          b("Les menus déroulants passent toujours au-dessus du contenu, sans transparence, même sur l'éditeur de builds ou le draft.", "Dropdown menus always sit above the content, fully opaque, even on the build editor or the draft."),
          b("La barre d'onglets du jeu se colle exactement sous l'en-tête (plus de ligne de texte qui passe entre les deux).", "The game tabs bar now sticks exactly under the header (no more text line showing between them)."),
          b("Recherche générale : le nom exact passe avant, puis le début du nom, puis le reste ; à rang égal, le jeu de la page.", "General search: the exact name comes first, then the start of the name, then the rest; at equal rank, the page's game."),
          b("Titre de l'accueil construit à partir des jeux actifs.", "Home title built from the active games."),
          b("Une étiquette « Nouveau » pendant deux semaines sur les entrées de menu et les cartes récentes (un simple point sur téléphone).", "A \"New\" tag for two weeks on recent menu entries and cards (a simple dot on phones)."),
        ],
      },
      {
        title: b("Recette du 23 décembre", "December 23 review fixes"),
        items: [
          b("Pronostics : les étapes se replient après ton premier vote, un bouton « Retirer mon vote » est visible, et le solde de l'en-tête montre ce qui est disponible.", "Predictions: the steps fold after your first vote, a visible \"Withdraw my vote\" button, and the header balance shows what is available."),
          b("Mon compte : un sommaire et quatre groupes (Profil, Connexion et sécurité, Comptes de jeu, Préférences et données).", "My account: a table of contents and four groups (Profile, Sign-in and security, Game accounts, Preferences and data)."),
          b("WoW en français : noms de classes traduits et royaumes avec une majuscule.", "WoW in French: class names translated and realm names capitalised."),
          b("Mythique+ : conseils de créateurs pour la saison 2, rangés par donjon (page Mythique+) et par spécialisation (page Conseils), en français et en anglais.", "Mythic+: creator tips for season 2, sorted by dungeon (Mythic+ page) and by specialization (Tips page), in French and English."),
          b("JcJ : conseils de créateurs pour la saison 2 (arène 3c3, champs de bataille cotés, compositions), par classe et sur la page Conseils JcJ, en français et en anglais.", "PvP: creator tips for season 2 (3v3 arena, rated battlegrounds, compositions), by class and on the PvP tips page, in French and English."),
          b("WoW Forever : 180 conseils de créateurs sur la montée en niveau (routes par faction, donjons, métiers, talents) et le JcJ (champs de bataille, rangs, équipement, classes), en français et en anglais ; les chiffres portent la date de leur vidéo.", "WoW Forever: 180 creator tips on leveling (routes by faction, dungeons, professions, talents) and PvP (battlegrounds, ranks, gear, classes), in French and English; figures carry the date of their video."),
          b("WoW : « Saison · données du jour » sur le JcJ, le Mythique+, le butin et les raids Forever.", "WoW: \"Season · data from\" date on PvP, Mythic+, loot and Forever raids."),
          b("Accueil : titre sans DoW IV, SC2, HotS ; dernières vidéos AoE IV dans la langue de la page.", "Home: title without DoW IV, SC2, HotS; latest AoE IV videos in the page's language."),
          b("Pages plus légères : conseils, simulateur et notes de version s'affichent par tranches ; tier list Mythique+ plus rapide.", "Lighter pages: tips, simulator and release notes load in slices; faster Mythic+ tier list."),
          b("Mobile : tier list LoL lisible, âges du simulateur entiers, zones tactiles de 40 px sur les accueils.", "Mobile: readable LoL tier list, whole age names in the simulator, 40 px touch targets on the homes."),
        ],
      },
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("Fiche d'un Pokémon : 196 conseils de créateurs (doubles, décembre 2026), avec le lien vers la vidéo.", "Pokémon page: 196 creator tips (doubles, December 2026), with a link to the video."),
        ],
      },
    ],
  },
  {
    date: "2026-12-23",
    title: b("Pokémon Champions : les plus apportés et le test de ton équipe", "Pokémon Champions: most brought and a team test"),
    summary: b(
      "La méta montre les Pokémon réellement apportés au combat, et le constructeur teste ton équipe contre les plus joués.",
      "The meta shows the Pokémon actually brought to battle, and the builder tests your team against the most played.",
    ),
    groups: [
      {
        title: b("WoW", "WoW"),
        items: [
          b("Tier list JcJ : le filtre de cote ne propose que des paliers qui changent vraiment la liste.", "PvP tier list: the rating filter only offers floors that really change the list."),
          b("Hôtel des ventes Forever : les catégories (armes, armures, recettes, sacs) fouillent plus d'objets, et les objets sans fiche Forever affichent leur nom.", "Forever auction house: categories (weapons, armor, recipes, bags) search more items, and items without a Forever entry show their name."),
        ],
      },
      {
        title: b("WoW Forever", "WoW Forever"),
        items: [
          b("Tier list de raid Forever, boss par boss, d'après les meilleurs parses de Warcraft Logs.", "Forever raid tier list, boss by boss, from Warcraft Logs' best parses."),
          b("Guides de niveau, donjons, or et JcJ : filtre par classe avec icônes, conseils rangés par type.", "Leveling, dungeons, gold and PvP guides: class filter with icons, tips sorted by type."),
          b("WoW Forever : vidéos de guides choisies à la main (montée en niveau, raids et boss, métiers et or, PvP), dans la langue de la page d'abord.", "WoW Forever: hand-picked guide videos (leveling, raids and bosses, professions and gold, PvP), in the page language first."),
          b("Guide des boss de raid : Barrow Deeps, toutes les fiches, boss secret compris, avec capacités, dernier correctif et source.", "Raid boss guide: Barrow Deeps, every sheet, secret boss included, with abilities, last hotfix and source."),
          b("Montée en niveau refaite : trois étapes (démarrer, quêtes et donjons, or et montures) puis une carte par classe ; pages de classe avec filtre par sujet.", "Leveling reworked: three steps (getting started, quests and dungeons, gold and mounts) then one card per class; class pages with a topic filter."),
          b("Seules les 9 classes de Forever apparaissent, avec leurs vraies spécialisations (Combat chez le voleur, Maîtrise des bêtes chez le chasseur).", "Only Forever's 9 classes show, with their real specializations (Combat for the rogue, Beast Mastery for the hunter)."),
          b("Recherche : nom puis espace, plus de choix EU/US, texte adapté quand on cherche une guilde.", "Search: name then space, no more EU/US choice, text adapted when looking for a guild."),
          b("Fiche personnage : la guilde est cliquable, 6 emplacements à gauche et à droite, armes et bijoux dessous.", "Character sheet: the guild is clickable, 6 slots on each side, weapons and trinkets below."),
          b("Classements de raid : icône de classe et lien vers la recherche de chaque joueur.", "Raid rankings: class icon and a link to each player's search."),
          b("Nouveaux conseils de créateurs : stratégies boss par boss (raids et donjons, par rôle) sur les pages Boss et Donjons, et un conseil par métier (avec l'or) sur Or et métiers. Les prix portent la date de leur vidéo.", "New creator tips: boss-by-boss strategies (raids and dungeons, by role) on the Boss and Dungeons pages, and tips per profession (gold included) on Gold and professions. Prices carry the date of their video."),
        ],
      },
      {
        title: b("WoW Forever", "WoW Forever"),
        items: [
          b("Hôtel des ventes : des noms clairs (Alliance, Horde, Blackwater) à la place des numéros, un filtre par catégorie comme en jeu, et la recherche par nom d'objet.", "Auction house: clear names (Alliance, Horde, Blackwater) instead of numbers, a category filter like in game, and search by item name."),
        ],
      },
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("Méta : les plus apportés, avec leur taux de victoire, lus dans les replays publics du règlement M-D.", "Meta: the most brought Pokémon with their win rate, read from public Reg M-D replays."),
          b("Constructeur : pour chaque Pokémon de ton équipe, quelles menaces peuvent le mettre K.O.", "Builder: for each Pokémon on your team, which threats can knock it out."),
        ],
      },
      {
        title: b("World of Warcraft", "World of Warcraft"),
        items: [
          b("Taux de victoire et part Horde pour chaque spécialisation, d'après les matchs de la saison.", "Win rate and Horde share for each specialization, from the season's matches."),
          b("Filtre de cote minimum : toutes, 1800+, 2150+ ou 2400+.", "Minimum rating filter: all, 1800+, 2150+ or 2400+."),
          b("Fiche personnage : taux de victoire de chaque classement JcJ.", "Character sheet: win rate for each PvP bracket."),
          b("Fiche personnage : une page JcJ détaillée (cote, palier, résultats et place de ta spé dans la tier list).", "Character sheet: a detailed PvP page (rating, tier, results and where your spec stands in the tier list)."),
          b("Nouvelle page Conseils JcJ : 96 conseils de créateurs par classe.", "New PvP tips page: 96 creator tips by class."),
        ],
      },
    ],
  },
  {
    date: "2026-12-22",
    title: b("Plus de conseils de créateurs pour LoL et AoE IV", "More creator tips for LoL and AoE IV"),
    summary: b(
      "Les fiches LoL gagnent 191 conseils et AoE IV 356, tirés de vidéos récentes.",
      "LoL pages gain 191 tips and AoE IV 356, taken from recent videos.",
    ),
    groups: [
      {
        title: b("Quelle civ pour moi et Apprendre", "Which civ for me and Learn"),
        items: [
          b("« Quelle civ pour moi ? » pose une question par écran, puis révèle ta civ sur une roue aux couleurs du logo, avec son setup, son plan et un podium.", "\"Which civ for me?\" asks one question per screen, then reveals your civ on a wheel in the logo's colours, with its set-up, its plan and a podium."),
          b("L'onglet Apprendre a sa page d'accueil, comme Outils : toutes les pages à apprendre en un coup d'œil.", "The Learn tab has its own landing page, like Tools: every page to learn from at a glance."),
        ],
      },
      {
        title: b("Historique de parties et pages profondes", "Game history and deep pages"),
        items: [
          b("Dans une partie dépliée, le drapeau de chaque civ mène à sa fiche et la carte à sa page.", "In an unfolded game, each civ's flag opens its page and the map opens its page."),
          b("Dix parties d'abord, puis « Voir plus » en ajoute dix, sans perdre ta place.", "Ten games first, then \"Show more\" adds ten, without losing your place."),
          b("Statistiques sur téléphone : les blocs secondaires sont repliés.", "Statistics on phones: secondary blocks are folded."),
          b("Sur ordinateur, le haut des pages de profil, de parties et de fiches est resserré : le titre arrive plus vite.", "On desktop, the top of profile, games and sheet pages is tighter: the title comes sooner."),
        ],
      },
      {
        title: b("Accueil", "Home"),
        items: [
          b("Tuiles de jeux sur téléphone : libellé sous le nom du jeu, plus de « 1 » devant, dernière tuile sur toute la largeur.", "Game tiles on phones: label under the game name, no more \"1\" in front, last tile at full width."),
          b("Nouveaux libellés : Analyse et méta, Équipes et combats, Mythique+ et PvP, Armurerie.", "New labels: Analysis and meta, Teams and battles, Mythic+ and PvP, Armory."),
        ],
      },
      {
        title: b("League of Legends", "League of Legends"),
        items: [
          b("191 conseils de plus sur les fiches champion (builds, runes, objets, macro et fin de partie), tirés de 35 vidéos récentes et relus contre les sous-titres et les notes de patch.", "191 more tips on champion pages (builds, runes, items, macro and late game), taken from 35 recent videos and checked against the subtitles and patch notes."),
        ],
      },
      {
        title: b("Jeux en pause", "Games on pause"),
        items: [
          b("Heroes of the Storm, StarCraft II, TFT et Dawn of War IV sont mis en pause le temps de trouver des données fiables : leurs pages affichent un message clair, et tout le travail déjà fait est gardé pour leur retour.", "Heroes of the Storm, StarCraft II, TFT and Dawn of War IV are on pause while we look for reliable data: their pages show a clear message, and all the work done so far is kept for their return."),
        ],
      },
      {
        title: b("Age of Empires IV · conseils", "Age of Empires IV · tips"),
        items: [
          b("1 003 conseils de plus tirés de 180 vidéos (Rus, Tughlaq, Lancastre, Ottomans, Zhu Xi, Maliens, puis Jin, Horde d’or, Sengoku, Macédoniens et les autres civilisations) de décembre 2025 à juin 2026, relus contre les sous-titres et remis à jour des patchs sortis depuis (coûts, bonus et capacités changés).", "1,003 more tips from 180 videos (Rus, Tughlaq, Lancaster, Ottomans, Zhu Xi, Malians, then Jin, Golden Horde, Sengoku, Macedonians and the other civilizations) between December 2025 and June 2026, checked against the subtitles and brought up to date with the patches released since (changed costs, bonuses and abilities)."),
        ],
      },
      {
        title: b("WoW Forever", "WoW Forever"),
        items: [
          b("Hôtel des ventes : les objets les plus échangés et les plus chers, par hôtel, ou un objet précis.", "Auction house: the most traded and most expensive items per house, or one specific item."),
          b("Classements de raid d'après Warcraft Logs : les 20 meilleurs parses par spécialisation et par boss.", "Raid rankings from Warcraft Logs: the top 20 parses per specialization and boss."),
          b("Guides de montée en niveau, de donjons, d'or et de métiers, et méta JcJ, tirés de vidéos de créateurs.", "Guides for leveling, dungeons, gold and professions, plus PvP meta, taken from creator videos."),
        ],
      },
    ],
  },
  {
    date: "2026-12-20",
    title: b("Une première équipe de location 1DIFF", "A first 1DIFF rental team"),
    summary: b(
      "1DIFF publie maintenant ses propres équipes avec leur code de location : copie-la dans le jeu en un instant.",
      "1DIFF now publishes its own teams with their rental code: copy one into the game in a moment.",
    ),
    groups: [
      {
        title: b("WoW et WoW Forever · conseils par classe", "WoW and WoW Forever · tips by class"),
        items: [
          b("Nouvelle section « Conseils par classe » (menu Guides) : plus de 900 conseils lus dans des vidéos de créateurs, rangés par classe et spécialisation avec leurs icônes : builds et talents, plans de jeu, contres et réflexes. Chaque conseil renvoie vers la vidéo d'origine.", "New \"Tips by class\" section (Guides menu): over 900 tips read in creators' videos, sorted by class and specialization with their icons: builds and talents, game plans, counters and reflexes. Each tip links to the original video."),
          b("WoW Retail et WoW Forever ont chacun leurs conseils, séparés.", "WoW Retail and WoW Forever each have their own tips, kept apart."),
        ],
      },
      {
        title: b("Mode jour et WoW", "Day mode and WoW"),
        items: [
          b("En mode jour, les notes et les textes moutarde ou turquoise sont plus foncés et se lisent mieux.", "In day mode, scores and mustard or teal texts are darker and easier to read."),
          b("Le menu de WoW et de WoW Forever reprend les mêmes mots que les autres jeux : Mon profil, Apprendre, Compétition.", "The WoW and WoW Forever menus use the same words as the other games: My profile, Learn, Compete."),
        ],
      },
      {
        title: b("Navigation", "Navigation"),
        items: [
          b("Le fil d'Ariane des profils et des parties affiche « Profil » et « Partie » au lieu d'un numéro.", "The breadcrumb of profiles and games shows \"Profile\" and \"Game\" instead of a number."),
          b("Depuis une analyse de partie, le retour mène à la liste des parties ; la carte et la civilisation du titre sont cliquables.", "From a game analysis, the back link goes to the list of games; the map and the civilization in the title are clickable."),
          b("Les icônes de spécialisation WoW sont plus grandes sur téléphone.", "WoW specialization icons are bigger on a phone."),
        ],
      },
      {
        title: b("WoW Forever · fiche personnage", "WoW Forever · character sheet"),
        items: [
          b("Les objets de Forever retrouvent leurs icônes et leur niveau d'objet, un objet sans icône garde un pictogramme au lieu d'une case vide, et les liens vers des pages Retail ont disparu.", "Forever items get their icons and item level back, an item without an icon keeps a glyph instead of a blank box, and links to Retail pages are gone."),
          b("Le personnage est plus grand au centre, avec ses statistiques juste dessous.", "The character is bigger in the middle, with its stats right below."),
        ],
      },
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("Les fiches d'équipe affichent enfin les vrais textes (nature, catégorie, puissance, précision, priorité) au lieu de codes.", "Team pages now show the real texts (nature, category, power, accuracy, priority) instead of raw codes."),
          b("Les équipes de référence comptent désormais des équipes de location 1DIFF, avec leurs vrais sets (points d'entraînement compris) et leur code : la première est une équipe Pluie, Pelipper, Archaludon et Staraptor.", "Reference teams now include 1DIFF rental teams, with their exact sets (training points included) and their code: the first is a Rain team with Pelipper, Archaludon and Staraptor."),
        ],
      },
      {
        title: b("WoW Forever · guildes", "WoW Forever · guilds"),
        items: [
          b("Sur la page d'une guilde Forever : tri par grade, niveau, nom ou classe, recherche d'un membre, et le nom de famille s'affiche avec chaque pseudo.", "On a Forever guild page: sort by rank, level, name or class, find a member, and every character now shows its surname."),
        ],
      },
    ],
  },
  {
    date: "2026-12-14",
    title: b("Accueils au même format, menus plus clairs", "Same layout for every home, clearer menus"),
    summary: b(
      "Les accueils des 9 jeux ont le même en-tête, les menus Pokémon et WoW sont mieux rangés, et Ma progression AoE IV tient en moins de place.",
      "The homes of the 9 games share the same header, the Pokémon and WoW menus are better sorted, and AoE IV My progress takes less room.",
    ),
    groups: [
      {
        title: b("Téléphone", "Phone"),
        items: [
          b("« Mes parties » ne se dézoome plus sur Android quand tu as plusieurs comptes.", "\"My games\" no longer zooms out on Android when you have several accounts."),
        ],
      },
      {
        title: b("Age of Empires IV", "Age of Empires IV"),
        items: [
          b("Mon plan : nouvelle page « Ma semaine », ouverte depuis une carte en tête du plan. Ta semaine sur les civs de ton plan, ou sur une seule, en quatre parties : en chiffres (jour par jour, cote, note, meilleure partie), ce qui a fonctionné, ce qui n'a pas fonctionné, et la chose à travailler. Elle remplace la vue « Cette semaine » de Mon bilan.", "My plan: new \"My week\" page, opened from a card at the top of the plan. Your week on the civs of your plan, or on one of them, in four parts: in figures (day by day, rating, score, best game), what worked, what did not, and the thing to work on. It replaces the \"This week\" view of My review."),
          b("Mon plan : l'ajout d'une civ explique maintenant à quoi il sert et ce que veulent dire « civ de travail » et « civ de secours ». Le nombre de parties, le mode et la date de départ sont rangés dans « Réglages du suivi », avec des valeurs par défaut.", "My plan: adding a civ now explains what it is for and what \"main civ\" and \"backup civ\" mean. The number of games, the mode and the start date are tucked into \"Tracking settings\", with default values."),
          b("Mon profil > Progression : nouveau cadre « Mon plan ». Mes civs (deux de travail, une de secours, avec le build suivi, le plan de jeu et les pièges à éviter tirés des conseils vidéo), Mes objectifs (une seule liste, avec l'état de ta dernière partie) et Mon bilan (cette semaine ou tes 25 dernières parties, puis la prochaine chose à travailler). Tes objectifs de civilisation deviennent les civs du plan, rien n'est perdu. Le reste de la page se replie dessous, et la page Statistiques renvoie vers ce bilan au lieu d'en afficher un second. À la fin du test « Quelle civ pour moi ? », un bouton ajoute tes civs au plan.", "My profile > Progress: new \"My plan\" frame. My civs (two to work on, one backup, with the build you follow, the game plan and the pitfalls to avoid from the video tips), My goals (a single list, with how your last game went) and My review (this week or your last 25 games, then the next thing to work on). Your civilization goals become the plan's civs, nothing is lost. The rest of the page folds below, and the Statistics page links to this review instead of showing a second one. At the end of the \"Which civ for me?\" quiz, a button adds your civs to the plan."),
          b("Statistiques, bloc Cartes : deux tops par taux de victoire, tes meilleures cartes et celles à travailler, sur les cartes jouées assez souvent pour que le chiffre ait un sens.", "Statistics, Maps block: two tops by win rate, your best maps and the ones to work on, over maps played often enough for the figure to mean something."),
          b("Statistiques en équipe : dans les blocs « Avec tes coéquipiers », les compos et les cartes sont maintenant les plus jouées, avec leur taux de victoire. Un 100 % sur deux ou trois parties ne passe plus devant.", "Team statistics: in the \"With your teammates\" blocks, line-ups and maps are now the most played ones, with their win rate. A 100% over two or three games no longer comes first."),
          b("Builds : chaque ligne indique la saison pour laquelle le build a été écrit. Les mieux notés ont parfois plusieurs saisons de retard.", "Builds: each line shows the season the build was written for. The best rated ones can be several seasons old."),
          b("Parties personnalisées : avec le filtre « Personnalisées » de l'historique, un bilan de tes victoires et défaites, par adversaire, par civilisation jouée et par carte. Il indique sur combien de parties il porte et reste à part des statistiques classées.", "Custom games: with the \"Custom\" filter of the history, a record of your wins and losses, by opponent, by civilization played and by map. It says how many games it covers and stays apart from ranked statistics."),
          b("Historique des parties : les filtres Classées et Rapides répondent plus vite au premier clic (la liste n'attend plus les parties personnalisées, et les unités de chaque ligne s'affichent au plus tard après 2 secondes).", "Games history: the Ranked and Quick filters answer faster on the first click (the list no longer waits for custom games, and each row's units show after 2 seconds at most)."),
          b("Ma progression s'ouvre plus vite avec plusieurs comptes : les listes de parties ne sont plus demandées plusieurs fois, les parties déjà lues ne sont plus relues à chaque visite, et la page pèse presque deux fois moins lourd.", "My progress opens faster with several accounts: game lists are no longer requested several times, games already read are not read again on each visit, and the page is almost half as heavy."),
          b("Historique des parties : avec « Classées », les formats 1v1, 2v2, 3v3 et 4v4 étaient grisés à tort, c'est corrigé. « Personnalisées » reste toujours cliquable, y compris dans Mes parties avec tous les comptes.", "Games history: with \"Ranked\", the 1v1, 2v2, 3v3 and 4v4 formats were wrongly greyed out, now fixed. \"Custom\" always stays clickable, including in My games with all accounts."),
          b("Historique des parties : deux choix courts remplacent la longue ligne de modes coupée à droite. Le type (Toutes, Classées, Rapides, Personnalisées) puis le format (1v1, Équipe, 2v2, 3v3, 4v4), tous visibles sur téléphone, et un choix sans partie est grisé. Les parties personnalisées rejoignent la liste à leur date, avec leur étiquette, sans note ni Elo, et restent hors des statistiques.", "Games history: two short choices replace the long row of modes that was cut off on the right. The kind (All, Ranked, Quick, Custom) then the format (1v1, Team, 2v2, 3v3, 4v4), all visible on a phone, and a choice with no game is greyed. Custom games join the list at their date, with their tag, without grade or Elo, and stay out of statistics."),
          b("Mes tournois, nouvelle entrée du menu Mon profil : tes tournois 1DIFF en cours avec le match à jouer et le lien vers la room, ceux à venir, ceux terminés avec ta place, et ceux que tu organises. Le profil d'un autre joueur a le même onglet Tournois, et le bloc du profil devient un résumé.", "My tournaments, a new entry in the My profile menu: your 1DIFF tournaments in progress with the match to play and the link to the room, those to come, those finished with your place, and the ones you organize. Another player's profile has the same Tournaments tab, and the profile block becomes a summary."),
          b("Draft en 2v2 et 3v3 : comme en 1v1, une équipe ne peut plus reprendre une civ qu'elle a déjà jouée dans la série. Dans une très longue série, les civs des premières parties reviennent quand il n'en reste plus assez.", "Draft in 2v2 and 3v3: like in 1v1, a team can no longer pick a civ it already played in the series. In a very long series, the first games' civs come back when too few are left."),
          b("Ma progression s'ouvre plus vite : les chiffres de chaque partie finie sont gardés une fois pour toutes, donc ton bilan et tes habitudes de jeu n'attendent plus la relecture de toute ta saison, même juste après une mise à jour du site.", "My progress opens faster: the figures of each finished game are kept once and for all, so your review and your play habits no longer wait for your whole season to be read again, even right after a site update."),
          b("Parties personnalisées : la carte apparaît aussi dans « Mes parties » quand tu as plusieurs comptes reliés.", "Custom games: the card also shows in \"My games\" when you have several linked accounts."),
          b("Vidéos : la vraie chaîne des tournois EGC (Elite Gaming Channel) est de retour dans les vidéos AoE IV.", "Videos: the real EGC tournament channel (Elite Gaming Channel) is back in the AoE IV videos."),
          b("Recherche : le nom exact d'un champion, d'une unité ou d'un Pokémon passe avant les joueurs qui portent ce nom.", "Search: the exact name of a champion, a unit or a Pokémon comes before the players who took that name."),
          b("Éditeur de builds : « Mes builds » dit sur quel compte il cherche, et prévient quand la liste n'a pas pu être lue au lieu de paraître vide.", "Build editor: \"My builds\" says which account it looks at, and warns when the list could not be read instead of looking empty."),
          b("Vidéos, tous les jeux : une chaîne dont aucune vidéo récente ne parle du jeu n'est plus affichée, quatre chaînes prises pour d'autres sont retirées (WoW et Pokémon Champions), et les « Dernières sorties » ne montrent plus que des vidéos de moins de 45 jours, les plus récentes d'abord.", "Videos, every game: a channel none of whose recent videos is about the game is no longer shown, four channels mistaken for others are removed (WoW and Pokémon Champions), and the latest releases only show videos less than 45 days old, newest first."),
          b("Vidéos : une chaîne sans rapport avec le jeu (un homonyme d'EGCTV) est retirée des dernières sorties et des chaînes suivies.", "Videos: a channel unrelated to the game (a namesake of EGCTV) is removed from the latest releases and the followed channels."),
          b("Parties personnalisées : tes parties d'entraînement entre joueurs apparaissent sous ton historique (résultat, civs, carte, durée), et tes 1 contre 1 d'entraînement contre un joueur dans l'onglet Comparer. Elles restent à part : rien ne change dans tes stats classées ni dans Ma progression.", "Custom games: your training games between players show under your history (result, civs, map, length), and your one against one trainings against a player in the Compare tab. They stay apart: nothing changes in your ranked stats or in My progress."),
          b("Draft et tournois, nouvelles règles : chaque joueur bannit des civs à son adversaire seulement, et les civs se choisissent à tour de rôle, à la vue de tous. Une civ prise n'est plus disponible pour l'autre dans la partie, et une civ que tu as déjà jouée dans la série ne peut plus être reprise.", "Draft and tournaments, new rules: each player bans civs from their opponent only, and civs are picked in turn, in the open. A civ taken is no longer free for the other side in that game, and a civ you already played in the series can't be picked again."),
          b("Tournois : l'organisateur peut supprimer son tournoi, et le nombre de bans de civilisation choisi s'affiche sur la page. Dans la room d'un match, seuls ses deux joueurs voient le bouton pour rejoindre.", "Tournaments: the organizer can delete their tournament, and the chosen number of civilization bans shows on the page. In a match room, only its two players see the join button."),
          b("Accueil : ta tier list reste celle du 1v1 classé, au palier de ton rang solo, ou de ton rang en équipe si tu n'es pas classé en solo.", "Home: your tier list stays the ranked 1v1 one, at the league of your solo rank, or of your team rank when you have no solo rank."),
          b("Éditeur de builds : un message dit ce qui manque quand le bouton Enregistrer est grisé.", "Build editor: a message says what is missing when the Save button is greyed out."),
          b("Éditeur de builds : les images s'affichent directement dans la ligne de l'étape, à la place des noms entre accolades et de l'aperçu en double.", "Build editor: pictures show right in the step's line, instead of names in braces and a second preview line."),
          b("Ma progression s'affiche plus vite : l'en-tête, la saison et la vitrine arrivent tout de suite, le bilan suit dès qu'il est prêt.", "My progress shows faster: the header, the season and the showcase come at once, the review follows as soon as it is ready."),
          b("Vidéos de tous les jeux : les dernières sorties ne passent plus derrière de vieilles vidéos quand YouTube ne donne pas leur date.", "Videos of every game: the latest uploads no longer come after old videos when YouTube gives no date for them."),
          b("Dernières sorties vidéo : toutes les chaînes suivies y passent à tour de rôle, une chaîne ne prend plus toute la rangée, et une chaîne que YouTube refuse un moment garde ses dernières vidéos (valable pour tous les jeux).", "Latest videos: every followed channel takes its turn, one channel no longer fills the row, and a channel YouTube refuses for a while keeps its last videos (true for every game)."),
          b("La tier list de l'accueil suit ton classement : le mode où tu es classé (en équipe si tu n'as pas de rang solo) et ta ligue, avec son logo.", "The home tier list follows your rank: the mode where you are ranked (team when you have no solo rank) and your league, with its logo."),
          b("Les builds ont leur propre menu : tous les builds, l'éditeur et tes favoris.", "Builds have their own menu: all builds, the editor and your favourites."),
          b("Favoris : un cœur sur un build le garde sur ton compte, et tes favoris passent en tête des builds de l'overlay. Tu peux ramener ceux d'aoe4guides en collant leurs liens.", "Favourites: a heart on a build keeps it on your account, and your favourites come first among the overlay's builds. You can bring those of aoe4guides by pasting their links."),
          b("Éditeur de builds refait : une ligne par étape, ajout d'une étape en un clic ou avec Alt+Entrée, images du jeu à insérer, import et export de fichiers d'overlay, et copie d'un build existant pour le modifier.", "Build editor redone: one line per step, a step added in one click or with Alt+Enter, game pictures to insert, import and export of overlay files, and a copy of an existing build to edit."),
          b("Page d'un build : courbe des villageois par ressource avec les passages d'âge, envoi vers ton téléphone, et tri de la liste par recommandés, plus vus ou nouveautés.", "Build page: villagers per resource curve with the age ups, send to your phone, and the list sorted by recommended, most viewed or newest."),
          b("Créateur de tournoi (menu Outils) : élimination simple ou double, poules puis arbre, rondes suisses ou toutes rondes, en 1v1, 2v2 ou 3v3. Les joueurs s'inscrivent avec le lien, chaque match ouvre sa room de draft, et le score de la room remplit l'arbre tout seul.", "Tournament maker (Tools menu): single or double elimination, groups then bracket, Swiss rounds or round robin, in 1v1, 2v2 or 3v3. Players register with the link, each match opens its draft room, and the room's score fills the bracket by itself."),
          b("Draft : l'hôte choisit le nombre de civilisations bannies par joueur, de 0 à 4.", "Draft: the host chooses how many civilizations each player bans, from 0 to 4."),
          b("Badges : un onglet « Badges » sur chaque profil (et dans Mon profil) réunit tous les badges du joueur. Nouveau badge de style « Setup & Strike » pour ceux qui s'installent puis frappent, et Exotique se gagne maintenant avec une civ choisie par moins de 3 % des joueurs.", "Badges: a “Badges” tab on every profile (and in My profile) gathers all of the player's badges. New style badge “Setup & Strike” for those who set up then strike, and Exotic is now earned with a civ picked by fewer than 3% of players."),
          b("Éditeur de builds (menu Apprendre) : écris ton build order étape par étape, ouvre-le avec le minuteur comme les autres builds, suis-le dans l'overlay en partie (il passe en tête pour sa civilisation) et partage-le par son lien.", "Build editor (Learn menu): write your build order step by step, open it with the timer like any other build, follow it in the in-game overlay (it comes first for its civilization) and share it by its link."),
          b("Parcours par niveau (menu Apprendre) : débutant, intermédiaire et confirmé, six étapes chacun avec les bons conseils de la base 1DIFF et l'outil pour s'entraîner.", "Paths by level (Learn menu): beginner, intermediate and advanced, six steps each with the right tips from the 1DIFF base and the tool to practise."),
          b("Nouvel outil « Quelle civ pour moi ? » : 30 questions sur ta façon de jouer, et les civilisations qui te ressemblent avec leurs chiffres du moment dans ton mode.", "New tool, \"Which civ is for me?\": 30 questions about how you play, and the civilizations that fit you with their current numbers in your mode."),
          b("Draft : mode 2v2 et 3v3. Chaque capitaine draft pour son équipe, ses coéquipiers suivent les choix secrets de leur équipe et retrouvent la série sur leur profil.", "Draft: 2v2 and 3v3 mode. Each captain drafts for their team; teammates follow their team's secret picks and get the series on their profile."),
          b("Cartes : un onglet « Toutes les cartes » avec les 70 cartes du jeu, leurs vignettes, un filtre terrestre / hybride / eau et leur fiche au clic. Types de carte (terrestre, hybride, eau) revus avec Martin, et vignettes sans curseur pour 10 cartes de plus.", "Maps: an “All maps” tab with the game's 70 maps, their thumbnails, a land / hybrid / water filter and their sheet on click. Map types (land, hybrid, water) reviewed with Martin, and cursor-free thumbnails for 10 more maps."),
          b("Cartes : les vignettes du jeu et les noms français officiels des 70 cartes. La draft propose toutes les cartes, avec un filtre terrestre / hybride / eau, celles du classé 1v1 cochées par défaut.", "Maps: the game's thumbnails and official French names of all 70 maps. The draft offers every map, with a land / hybrid / water filter and the ranked 1v1 ones ticked by default."),
          b("Profil AoE IV : un bloc « Tournois 1DIFF » avec les séries jouées sur la draft 1DIFF (score validé par les deux joueurs, adversaire, civs et cartes de chaque partie). Chaque joueur choisit le profil où le résultat s'affiche ; les séries sans nom de tournoi sont rangées en séries amicales.", "AoE IV profile: a “1DIFF tournaments” block with the series played on the 1DIFF draft (score confirmed by both players, opponent, civs and maps of each game). Each player picks the profile the result shows on; series without a tournament name are listed as friendly series."),
          b("Outils : mode draft de tournoi entre deux comptes 1DIFF. Bans et choix de cartes (avec leurs images), bans de civilisations (avec leurs drapeaux), 2 civs secrètes par partie puis un snipe, minuteur par choix, lien spectateur, scores validés par les deux joueurs du BO1 au BO9 et récap à copier.", "Tools: tournament draft mode between two 1DIFF accounts. Map bans and picks (with their pictures), civilization bans (with their flags), 2 secret civs per game then a snipe, a timer per choice, a spectator link, scores confirmed by both players from BO1 to BO9 and a recap to copy."),
          b("Builds : « Atabeg », la pression en âge II des Ayyoubides aux pilleurs du désert, relevée dans la vidéo de Jeando Tutos.", "Builds: “Atabeg”, the Ayyubid Feudal pressure with Desert Raiders, written down from Jeando Tutos' video."),
          b("Le menu Outils montre aussi le quiz et l'entraînement aux raccourcis.", "The Tools menu now also shows the quiz and the hotkey training."),
          b("Outils : quiz AoE IV. Des questions à 4 réponses tirées des données du jeu (coûts, dégâts, points de vie, passages d'âge, contres), 3 niveaux, filtre par civilisation, erreurs qui reviennent, et un quiz du jour avec son classement et des 1Coins.", "Tools: AoE IV quiz. 4-answer questions drawn from the game data (costs, damage, hit points, age-ups, counters), 3 levels, a civilization filter, mistakes that come back, and a daily quiz with its ranking and 1Coins."),
          b("Analyse de partie : sur téléphone, le nom de chaque joueur du tableau de fin de partie mène à son profil (aussi dans Ressources et Villageois).", "Game analysis: on a phone, each player's name in the end-of-game table leads to their profile (also in Resources and Villagers)."),
          b("Analyse de partie, onglet Combats : les combats sur une frise de la partie, gagnés en vert et perdus en rouge, avec le détail des pertes.", "Game analysis, Fights tab: the fights on a time line of the game, won in green and lost in red, with each side's losses."),
          b("Simulateur : temps pour tuer en un contre un, et « Ce raid vaut-il le coup ? » (ressources prises contre unités perdues).", "Simulator: time to kill one against one, and “Is this raid worth it?” (resources taken against units lost)."),
          b("Builds : mode focus du minuteur, en plein écran avec seulement l'étape en cours.", "Builds: timer focus mode, full screen with only the step in progress."),
          b("Outils : entraînement aux raccourcis. Choisis ta civilisation, règle tes touches une fois (grille AZERTY ou QWERTY), puis entraîne-toi contre la montre.", "Tools: hotkey training. Pick your civilization, set your keys once (AZERTY or QWERTY grid), then train against the clock."),
          b("Ma progression : « Tes 20 dernières parties », ce qui fait gagner tes victoires et où tu gagnes (civilisation × durée de partie).", "My progress: “Your last 20 games”, what wins your games and where you win (civilization × game length)."),
          b("Analyse de partie : la partie en une ligne au-dessus des onglets (âges, réserve moyenne, combats gagnés et perdus, villageois perdus).", "Game analysis: the game on one line above the tabs (ages, average bank, fights won and lost, villagers lost)."),
          b("Analyse de partie : « Revoir la partie dans le jeu », un guide en 3 étapes pour ouvrir le replay officiel dans AoE IV, avec l'option de lancement à copier.", "Game analysis: “Watch the game again in AoE IV”, a 3-step guide to open the official replay in the game, with the launch option ready to copy."),
          b("Top 3 : garde un point comme objectif pour ta prochaine partie. L'overlay te le rappelle en jeu, et l'analyse suivante te dit s'il est réglé.", "Top 3: keep one point as the goal for your next game. The overlay reminds you in game, and the next analysis tells you whether it is fixed."),
          b("Encyclopédie : chaque fiche d'unité montre les conseils des créateurs sur cette unité, ce que les derniers patchs ont changé, et se compare à une autre unité (avec le combat dans le simulateur). Les fiches s'annoncent aussi mieux dans Google, avec leur coût et leurs contres.", "Encyclopedia: every unit sheet shows the creators' tips on that unit, what the latest patches changed, and compares with another unit (with the fight in the simulator). Sheets also show better in Google, with their cost and counters."),
          b("Fiche adversaire : sur le profil d'un autre joueur, dans la partie en cours et dans l'overlay, ses ouvertures récentes et comment le jouer, avec les conseils pour affronter sa civ.", "Scouting report: on another player's profile, in the live game and in the overlay, their recent openings and how to play them, with tips for facing their civ."),
          b("Ma progression : un bilan de la semaine (parties, Elo, note 1DIFF moyenne, MVP, objectifs, meilleure partie) à copier pour Discord.", "My progress: a weekly recap (games, Elo, average 1DIFF score, MVP, goals, best game) to copy for Discord."),
          b("Statistiques : en équipe, un bloc par groupe de coéquipiers habituels avec votre bilan, vos meilleures compos et vos meilleures cartes.", "Statistics: in team games, a block per group of usual teammates with your record, best line-ups and best maps."),
          b("Note 1DIFF plus juste : l'axe Contres reste affiché mais ne compte plus dans la note, car il ne départage pas victoires et défaites. La note passe au vert dès 60 (50 = la moyenne de ta partie). L'axe Économie devient Éco / pression : couper son éco pour attaquer compte, si l'attaque fait des dégâts avant 14:00.", "Fairer 1DIFF score: the Counters axis is still shown but no longer counts in the score, as it does not tell wins from losses apart. The score turns green from 60 (50 = your game's average). The Economy axis becomes Eco / pressure: pausing your economy to attack counts, when the attack does damage before 14:00."),
          b("Le site tient mieux quand beaucoup de profils de joueurs sont ouverts en même temps : les demandes à aoe4world sont limitées et patientent leur tour.", "The site holds up better when many player profiles are opened at the same time: requests to aoe4world are capped and wait their turn."),
          b("Les pages restent rapides même quand aoe4world est lent : les résumés de parties sont demandés par petits groupes, avec une pause si la source ne répond plus.", "Pages stay fast even when aoe4world is slow: game summaries are requested in small groups, with a pause when the source stops answering."),
          b("Encyclopédie : les variantes d'une même fiche (civilisation, âge) ne sont plus comptées comme des pages à part par Google. Le serveur est aussi un peu plus robuste et mieux surveillé.", "Encyclopedia: variants of the same page (civilization, age) are no longer counted by Google as separate pages. The server is also a bit sturdier and better monitored."),
          b("Les conseils tirés des vidéos de créateurs passent de 2 919 à 3 066, avec de nouvelles vidéos de Jeanne d'Arc et de ves_aoe.", "Tips taken from creator videos grow from 2,919 to 3,066, with new videos from Jeanne d'Arc and ves_aoe."),
          b("L'analyse de partie s'ouvre sur les joueurs et le tableau de fin de partie, avec des onglets collants : Joueurs, Économie, Combats, Builds.", "The game analysis opens on the players and the end-of-game table, with sticky tabs: Players, Economy, Fights, Builds."),
        ],
      },
      {
        title: b("En-tête", "Header"),
        items: [
          b("Le bouton « Jeux » et la loupe n'ont plus d'encadré : un fond léger apparaît seulement au survol.", "The \"Games\" button and the search icon no longer have a frame: a light background shows only on hover."),
        ],
      },
      {
        title: b("Pronostics · LoL par ligue", "Predictions · LoL by league"),
        items: [
          b("Sur les pronostics LoL, filtre les matchs par ligue (LEC, LCK, LPL…) et vois jusqu'à 60 matchs ouverts.", "On LoL predictions, filter matches by league (LEC, LCK, LPL…) and see up to 60 open matches."),
        ],
      },
      {
        title: b("Accueil", "Home"),
        items: [
          b("Les raccourcis sous la recherche suivent tes jeux liés ; sans compte, ils mélangent les jeux ouverts, avec l'icône du jeu.", "The shortcuts under the search follow your linked games; without an account they mix the open games, each with its icon."),
        ],
      },
      {
        title: b("Tout le site", "Whole site"),
        items: [
          b("Un fil d'Ariane sur les pages, un plan du site et des règles d'exploration revus pour que Google trouve mieux les pages utiles.", "Breadcrumbs on pages, a revised sitemap and crawl rules so Google finds the useful pages more easily."),
        ],
      },
      {
        title: b("Age of Empires IV", "Age of Empires IV"),
        items: [
          b("Pages de civilisation : chaque conseil montre d'un coup d'œil son âge, son thème (icône et couleur) et les unités dont il parle ; les longs conseils s'ouvrent d'un clic. Nouvelle section Matchups : choisis la civilisation adverse par son drapeau (seules celles qui ont des conseils apparaissent) pour voir les conseils du matchup, ton taux de victoire et comment battre cette civ. « Jouer contre » se filtre par la civilisation que tu joues.", "Civilization pages: each tip shows its age, theme (icon and colour) and the units it covers at a glance; long tips open with a click. New Matchups section: pick the opponent by its flag (only civilizations with tips show up) to see the matchup's tips, your win rate and how to beat that civ. \"Playing against\" filters by the civilization you play."),
          b("Plan de jeu d'équipe : quand toute l'équipe attaque tôt, c'est la civ la plus forte en fin de partie qui booste (Jeanne d'Arc reste sur son Féodal agressif), et la carte dit pourquoi un plan change ; une ligne résume la partie (avantage, serrée ou retard) et un score proche de 50 % n'est plus en rouge.", "Team game plan: when the whole team hits early, the civ strongest late booms (Jeanne d'Arc keeps her Feudal aggression), and the card says why a plan changes; one line sums up the game (ahead, close or behind) and a score near 50% is no longer red."),
          b("Conseils : 866 nouveaux conseils tirés des guides par civilisation de Beastyqt, Corvinus et Jeando (131 vidéos, dont « 2 jours 1 civ » Rus), classés par civilisation, adversaire, âge, unité et thème.", "Tips: 866 new tips from Beastyqt's, Corvinus's and Jeando's civilization guides (131 videos, including the Rus \"2 days 1 civ\"), sorted by civilization, opponent, age, unit and theme."),
          b("Profil, Statistiques et Ma progression : survole (ou touche, sur téléphone) une saison passée pour voir le rang le plus haut atteint dans cette saison, le rang de fin de saison, le classement mondial, le bilan et la dernière partie ; ta meilleure saison est signalée.", "Profile, Statistics and My progress: hover (or tap, on a phone) a past season to see the highest rank reached that season, the end of season rank, the world rank, the record and the last game; your best season is flagged."),
          b("Conseils : 155 doublons retirés (le même conseil dit dans plusieurs vidéos, comme attirer le sanglier vers sa base) ; on garde le plus complet.", "Tips: 155 duplicates removed (the same tip given in several videos, such as luring the boar to your base); the fullest one is kept."),
          b("Conseils : 1040 conseils de plus tirés de 216 vidéos récentes (Jeanne d'Arc et presque toutes les civilisations), vérifiés contre les sous-titres et les notes de patch.", "Tips: 1040 more tips from 216 recent videos (Joan of Arc and almost every civilization), checked against the subtitles and the patch notes."),
          b("Les vidéos des conseils et des pros s'ouvrent dans le lecteur 1DIFF ; dans l'appli, elles restent dans la fenêtre au lieu de partir dans un autre navigateur.", "Videos linked from tips and pros open in the 1DIFF player; in the app they stay in its window instead of opening in another browser."),
          b("Une page complète par civilisation, à la même adresse dans l'encyclopédie : en bref, meilleurs builds, conseils tirés des vidéos à ranger par âge, par unité, par adversaire ou par thème, comment la jouer contre elle, et les vidéos qui en parlent le plus. Une barre en haut mène à chaque partie de la page.", "One complete page per civilization, at the same address in the encyclopedia: overview, top builds, tips from videos to sort by age, unit, opponent or theme, how to play against it, and the videos that cover it most. A bar at the top leads to each part of the page."),
          b("Nouvelle page « Les bases » dans l'encyclopédie : les conseils qui valent pour toutes les civs (économie, défense, raids, combats, éclairage, erreurs à éviter). Les points à travailler de l'analyse de partie y mènent directement.", "New \"The basics\" page in the encyclopedia: the tips that hold for every civ (economy, defense, raids, fights, scouting, mistakes to avoid). The points to work on in the game analysis lead straight to it."),
          b("Les conseils des vidéos sont mieux rangés : environ 2 050 sont maintenant liés à une civilisation ou à un adversaire, contre 1 290 avant.", "Video tips are better sorted: about 2,050 are now tied to a civilization or an opponent, up from 1,290."),
          b("La tier list, les builds et l'outil Matchups mènent à la page de chaque civilisation.", "The tier list, builds and the Matchups tool lead to each civilization's page."),
          b("E-sport : les tournois de start.gg s'ajoutent à ceux de Liquipedia, sans doublon : un tournoi déjà connu du wiki n'apparaît qu'une fois. Les petites coupes communautaires (8 joueurs et plus) s'ouvrent sur start.gg.", "Esports: start.gg tournaments join Liquipedia's, with no duplicates: a tournament the wiki already lists shows up once. Small community cups (8 players or more) open on start.gg."),
          b("Analyse de partie : les armées par âge deviennent un tableau. À chaque âge, tu vois l'armée d'en face, ce que chaque joueur a produit (en %), l'armée idéale de sa civ contre elle, et la part de son armée qui tient l'échange.", "Match analysis: armies by age become a table. At each age you see the enemy army, what each player built (in %), their civ's ideal army against it, and the share of their army that holds the trade."),
          b("Compte : une case « Profil public » sur tes comptes vérifiés. Cochée, ton profil peut apparaître sur Google avec tes parties et tes statistiques ; décochée, il reste caché des moteurs de recherche.", "Account: a \"Public profile\" switch on your verified accounts. On, your profile can show up on Google with your games and statistics; off, it stays hidden from search engines."),
          b("Objectifs de la semaine : 1DIFF les choisit toujours pour toi, mais tu peux maintenant cocher jusqu'à 3 objectifs dans une liste. Ils restent sur ton compte d'une semaine à l'autre. Nouveaux objectifs au choix : note 1DIFF, MVP de l'équipe, part de l'impact, titre « L'agresseur », Féodal plus tôt, centre-ville sans temps mort, aucun villageois perdu avant 10:00, moins de villageois perdus sur la partie, dépenser ce que tu récoltes.", "Weekly goals: 1DIFF still picks them for you, but you can now tick up to 3 goals from a list. They stay on your account from week to week. New goals to pick: 1DIFF rating, team MVP, share of the impact, the \"Aggressor\" title, earlier Feudal, a town center that never idles, no villager lost before 10:00, fewer villagers lost in the game, spending what you gather."),
          b("Objectifs de la semaine : tu les choisis maintenant dans une liste déroulante, ligne par ligne, avec un bouton + pour en ajouter un (jusqu'à 3).", "Weekly goals: you now choose them from a drop-down list, one line each, with a + button to add one (up to 3)."),
          b("Villageois perdus : les villageois supprimés exprès pour faire de la place à l'armée (10 ou plus en 3 secondes, avec 90 villageois ou plus) ne comptent plus dans les statistiques, les points d'impact, le MVP et les objectifs. Les raids et les villageois envoyés au combat comptent toujours.", "Villagers lost: villagers deleted on purpose to make room for the army (10 or more within 3 seconds, with 90 or more villagers) no longer count in statistics, impact points, MVP and goals. Raids and villagers sent to fight still count."),
          b("Note 1DIFF : un passage Féodal, Château ou Impérial tardif ne fait plus jamais baisser la note. Les âges sont comparés aux joueurs de ta civilisation (un plan Féodal long avec Jeanne d'Arc n'est plus une faute) et ne comptent que s'ils te font monter.", "1DIFF rating: a late Feudal, Castle or Imperial Age never lowers the score anymore. Ages are compared to players of your civilization (a long Feudal plan with Joan of Arc is no longer a fault) and only count when they raise you."),
          b("Cavalerie des nouvelles civilisations mieux reconnue dans l'analyse : cavalerie à yari (Sengoku), pagodes de fer (Jin), riddari et cataphractes (Macédoniens), archers kipchaks (Horde d'or). Ils comptent pour le titre de cavalier, les réflexes face à la cavalerie lourde et les noms d'unités.", "Cavalry of the newer civilizations better recognized in the analysis: yari cavalry (Sengoku), iron pagodas (Jin), riddari and cataphracts (Macedonians), Kipchak archers (Golden Horde). They count for the cavalry title, the heavy-cavalry reflexes and unit names."),
          b("Encyclopédie : prix corrigés là où les données brutes oubliaient un bonus de civilisation. Jeanne d'Arc (technologies économiques -35 %), Maison de Lancastre (navires -10 %), Templiers (engins et atelier de siège -25 % de bois), Saint-Empire (emplacements -20 %, technologies d'université -10 %), Ordre du Dragon (emplacements -20 %), Écossais (meurtrières de port -50 %), Héritage de Zhu Xi (monuments -15 %).", "Encyclopedia: prices fixed where the raw data missed a civilization bonus. Joan of Arc (economic technologies -35%), House of Lancaster (ships -10%), Knights Templar (siege engines and workshop -25% wood), Holy Roman Empire (emplacements -20%, university technologies -10%), Order of the Dragon (emplacements -20%), Scots (dock arrowslits -50%), Zhu Xi's Legacy (landmarks -15%)."),
          b("Encyclopédie : le villageois affiche maintenant son vrai temps de production par civilisation et par âge. Les Français en sortent un toutes les 17 s environ (et non 19 s comme l'indiquaient les données brutes), jusqu'à 16 s à l'âge impérial.", "Encyclopedia: the villager now shows its real training time by civilization and by age. The French get one about every 17 s (not 19 s as the raw data said), down to 16 s in the Imperial Age."),
          b("Ma progression : nouvelle rubrique « Mes objectifs ». Fixe-toi un défi, par exemple 50 parties de Jeanne d'Arc à partir d'aujourd'hui, tous modes confondus et sur tous tes comptes. Tu suis le compteur, tes victoires et tes villageois perdus en moyenne.", "My progress: a new \"My goals\" section. Set yourself a challenge, for example 50 Joan of Arc games from today, every mode and all your accounts. You follow the count, your wins and your average villagers lost."),
          b("Objectifs de la semaine plus simples : 3 cases, et un clic sur une case ouvre la liste pour changer son objectif, le laisser à 1DIFF ou laisser la case vide. Les objectifs de volume (« 10 parties cette semaine », défi de civilisation) quittent cette liste.", "Simpler weekly goals: 3 cards, and a click on a card opens the list to change its goal, leave it to 1DIFF or leave the card empty. Volume goals (\"10 games this week\", civilization challenge) leave this list."),
          b("« Mes objectifs » devient « Objectifs de civilisation » : choisis la civ dans une liste avec ses drapeaux, et compte tes parties en solo, en team game ou dans tous les modes.", "\"My goals\" becomes \"Civilization goals\": pick the civ from a list with its flags, and count your games in solo, team games or every mode."),
          b("Pronostics : tous les tournois AoE IV en cours et à venir sont proposés, y compris les petites coupes de deux jours comme la VES Arena.", "Predictions: every ongoing and upcoming AoE IV tournament is offered, including short two-day cups like VES Arena."),
          b("Les conseils tirés des vidéos de créateurs passent de 866 à 2 919, pour l'analyse de partie et l'overlay.", "Tips taken from creator videos grow from 866 to 2,919, for the match analysis and the overlay."),
          b("Ton profil et celui d'un autre joueur ont les mêmes rubriques, dans le même ordre : Profil, Progression, Parties, Partie en cours, Statistiques, Historique de classement. Seule différence : sur le tien, tes comptes s'additionnent.", "Your profile and another player's have the same sections, in the same order: Profile, Progress, Games, Live game, Statistics, Rating history. The only difference: on yours, your accounts add up."),
          b("Ma progression : tes comptes sont dans la ligne « Tous mes comptes », et solo, équipe et saisons passées sont côte à côte sur ordinateur.", "My progress: your accounts sit in the \"All my accounts\" line, and solo, team and past seasons are side by side on computer."),
        ],
      },
      {
        title: b("Pokémon Champions et WoW", "Pokémon Champions and WoW"),
        items: [
          b("Pokémon : les équipes des tournois rejoignent le menu Méta.", "Pokémon: tournament teams move to the Meta menu."),
          b("WoW et WoW Forever : l’onglet « Moi » passe en deuxième, comme dans les autres jeux.", "WoW and WoW Forever: the \"Me\" tab moves to second place, as in the other games."),
        ],
      },
      {
        title: b("Tout le site", "Whole site"),
        items: [
          b("Le haut de l'accueil de chaque jeu suit le même modèle : titre, une phrase, puis la recherche ou les boutons principaux.", "The top of every game home follows the same model: title, one line, then the search or the main buttons."),
        ],
      },
    ],
  },
  {
    date: "2026-12-13",
    title: b("Conseils des créateurs : vérifiés et plus nombreux", "Creator tips: checked and more of them"),
    summary: b(
      "Les conseils tirés des vidéos de créateurs ont été relus un par un contre ce que dit la vidéo, corrigés quand il le fallait, et de nouvelles vidéos s'ajoutent.",
      "The tips taken from creator videos were checked one by one against what the video says, fixed where needed, and new videos join in.",
    ),
    groups: [
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("Sur téléphone, « La méta du moment » de l'accueil Pokémon passe sur une colonne : noms entiers, pourcentages et types lisibles.", "On phones, \"The current meta\" on the Pokémon home page is now a single column: full names, percentages and types are readable."),
          b("Le simulateur de dégâts a été comparé au moteur de combat sur des milliers de cas et corrigé : baie Chilan, Presse Volante, Lyophilisation, Cran, Carapace, Mâchouille, Éruption et Giclée à faible PV, Lame Solaire sous la pluie, Peau Sèche, Ciel Dégagé, Maladresse et l'arrondi des bonus.", "The damage calculator was compared with the battle engine on thousands of cases and fixed: Chilan Berry, Flying Press, Freeze-Dry, Guts, Shell Armor, Knock Off, Eruption and Water Spout at low HP, Solar Blade in rain, Dry Skin, Cloud Nine, Klutz and the rounding of bonuses."),
        ],
      },
      {
        title: b("Tout le site", "Whole site"),
        items: [
          b("Les petits textes sont plus grands et les pages profitent de toute la largeur des grands écrans.", "Small print is bigger and pages use the full width of large screens."),
          b("Sur ordinateur, les onglets du jeu restent en haut quand tu fais défiler la page.", "On computer, the game tabs stay at the top while you scroll."),
          b("Plus d'onglets grisés : une rubrique en attente de données apparaîtra dès qu'elle sera prête.", "No more greyed-out tabs: a section waiting for data will show up as soon as it is ready."),
          b("Sur téléphone, un en-tête plus simple : langue et thème sont dans le menu des jeux, et la loupe de l'en-tête suffit pour chercher.", "On phones, a simpler header: language and theme are in the games menu, and the header magnifier is all you need to search."),
          b("Les décorations « 1 » restent sur les accueils et laissent la place aux données ailleurs.", "The \"1\" decorations stay on the home pages and leave room for data elsewhere."),
        ],
      },
      {
        title: b("Age of Empires IV · analyse de partie", "Age of Empires IV · match analysis"),
        items: [
          b("Le Top 3 ne dit plus « beau travail » quand les chiffres clés montrent un écart : il te dit quoi travailler en équipe.", "The Top 3 no longer says \"nice work\" when the key figures show a gap: it tells you what to work on as a team."),
          b("Sur téléphone, le tableau de fin de partie devient une carte par joueur, sans colonnes coupées.", "On phones, the end-of-game table becomes one card per player, with no cut-off columns."),
          b("Dans « Où vont les ressources », ta carte passe en premier.", "In \"Where the resources go\", your card comes first."),
        ],
      },
      {
        title: b("Accueils", "Home pages"),
        items: [
          b("Sous la recherche, trois raccourcis : ta dernière partie analysée en un clic, la méta AoE IV et l'e-sport en direct.", "Under the search, three shortcuts: your last game analysed in one click, the AoE IV meta and live e-sports."),
          b("Chaque jeu dit ce que tu y trouves (« Analyse de parties », « Combat et méta », « Connexion requise »…), et le bandeau « Relie tes comptes » disparaît une fois tes comptes reliés.", "Each game says what you will find there (\"Match analysis\", \"Battles and meta\", \"Sign-in required\"…), and the \"Link your accounts\" banner goes away once your accounts are linked."),
          b("AoE IV : cartes de parties plus compactes, noms des civilisations dans la tier list, légende des niveaux de tournoi, conseil du jour découpé en points, et l'essentiel avant le conseil.", "AoE IV: more compact game cards, civilization names in the tier list, a legend for tournament tiers, the tip of the day split into points, and the key data before the tip."),
          b("LoL et HotS : la méta et les héros d'abord, le conseil du jour ensuite.", "LoL and HotS: meta and heroes first, the tip of the day after."),
          b("Le menu « Ladder » devient « Rangs et ligues », pour ne plus le confondre avec les classements.", "The \"Ladder\" menu becomes \"Ranks & leagues\", so it is not mixed up with the leaderboards."),
        ],
      },
      {
        title: b("WoW Forever · recherche", "WoW Forever · search"),
        items: [
          b("La recherche de WoW Forever reste sur WoW Forever (elle ne te renvoie plus vers Retail) et tu peux choisir de chercher un personnage ou une guilde.", "The WoW Forever search now stays on Forever (it no longer sends you to Retail) and you can pick a character or a guild."),
          b("Les noms de guilde avec espaces, accents ou apostrophes sont mieux reconnus.", "Guild names with spaces, accents or apostrophes are recognised more reliably."),
        ],
      },
      {
        title: b("Age of Empires IV", "Age of Empires IV"),
        items: [
          b("Ladder : une seule rangée de filtres de rang, de Bronze à Conquérant IV, avec les badges, des repères par ligue au survol ou à l'appui, et le nouveau badge Conquérant IV partout.", "Ladder: a single row of rank filters, from Bronze to Conquerant IV, with badges, per-league hints on hover or tap, and the new Conquerant IV badge everywhere."),
          b("Analyse de partie réordonnée et Top 3 plus compact ; drapeaux de civilisation dans « Où vont les ressources ».", "Match analysis reordered with a more compact Top 3; civilization flags in \"Where the resources go\"."),
          b("Ma progression : comptes et classements plus compacts, solo et équipe côte à côte, saisons passées alignées en colonnes.", "My progress: accounts and ranks are more compact, solo and team side by side, past seasons lined up in columns."),
          b("Accueil AoE IV : la tier list suit d'abord ton rang en solo.", "AoE IV home: the tier list follows your solo rank first."),
          b("866 conseils de créateurs dans l'analyse de partie et l'overlay (contre 499), pour toutes les civilisations, avec leur titre en anglais.", "866 creator tips in the match analysis and the overlay (up from 499), for every civilization, with English titles."),
        ],
      },
      {
        title: b("League of Legends", "League of Legends"),
        items: [
          b("Les fiches champion et la méta s'appuient sur 488 conseils de coachs (contre 197). Les conseils propres à Wild Rift n'y figurent pas.", "Champion pages and the meta rely on 488 coach tips (up from 197). Tips specific to Wild Rift are left out."),
        ],
      },
      {
        title: b("Heroes of the Storm, WoW, TFT", "Heroes of the Storm, WoW, TFT"),
        items: [
          b("HotS : conseils par héros et par carte mis à jour, et 20 conseils du jour. Ce que les sources ne confirment pas n'est plus affiché.", "HotS: hero and map tips updated, and 20 tips of the day. What the sources don't confirm is no longer shown."),
          b("WoW : les conseils qui concernent WoW Forever le disent clairement. TFT : un nom de composition corrigé.", "WoW: tips about WoW Forever now say so clearly. TFT: a composition name fixed."),
        ],
      },
    ],
  },
  {
    date: "2026-12-12",
    title: b("StarCraft II : des silhouettes plus parlantes", "StarCraft II: more expressive silhouettes"),
    summary: b(
      "Dans l'encyclopédie StarCraft II, chaque famille d'unités et de bâtiments a désormais sa propre silhouette (chars, marcheurs, vaisseaux, insectes, tours…).",
      "In the StarCraft II encyclopedia, each family of units and buildings now has its own silhouette (tanks, walkers, ships, bugs, towers…).",
    ),
    groups: [
      {
        title: b("WoW, Pokémon Champions, TFT · conseils des créateurs", "WoW, Pokémon Champions, TFT · creator tips"),
        items: [
          b("Un conseil du jour tiré de vidéos de créateurs sur l'accueil de WoW, de Pokémon Champions et de TFT, avec le lien vers la vidéo d'origine.", "A tip of the day from creator videos on the WoW, Pokémon Champions and TFT homes, with a link to the original video."),
          b("Sous les tier lists WoW (M+ et JcJ) et Pokémon, et sur la méta TFT : l'avis des créateurs, daté de leur vidéo, à comparer avec les chiffres.", "Under the WoW (M+ and PvP) and Pokémon tier lists, and on the TFT meta page: what creators think, dated by their video, to compare with the numbers."),
        ],
      },
      {
        title: b("League of Legends · l'avis des créateurs", "League of Legends · what creators say"),
        items: [
          b("Chaque fiche champion ajoute ce que disent les coachs : builds, contres, réflexes et plan de jeu, avec la vidéo source et un badge « À confirmer » quand une info est incertaine.", "Each champion page adds what coaches say: builds, counters, reflexes and game plan, with the source video and a \"To confirm\" badge when something is uncertain."),
          b("L'accueil LoL affiche un conseil du jour, et la tier list montre l'avis des créateurs sur la méta.", "The LoL home shows a tip of the day, and the tier list shows what creators think of the meta."),
        ],
      },
      {
        title: b("Heroes of the Storm : les conseils des créateurs", "Heroes of the Storm: creator tips"),
        items: [
          b("Chaque héros a une section « Conseils des créateurs » (talents, plan de jeu, comment le contrer), tirée de vidéos de HotS_Fox, McIntyre, Eowea, FanHOTS, Khaldor et Malganyr, avec un lien vers chaque vidéo. Ce qui vient d'un patch de test ou reste partiel est marqué « À revérifier ».", "Every hero has a \"Creator tips\" section (talents, game plan, how to counter), taken from videos by HotS_Fox, McIntyre, Eowea, FanHOTS, Khaldor and Malganyr, with a link to each video. Anything from a test patch or still partial is marked \"Re-check\". The tips are in French for now."),
          b("Cartes : les plans de jeu par carte se déplient sous chaque champ de bataille.", "Maps: game plans per map unfold under each battleground."),
          b("Accueil : un « Conseil du jour » change chaque jour.", "Home: a \"Tip of the day\" changes every day."),
        ],
      },
      {
        title: b("StarCraft II", "StarCraft II"),
        items: [b("Des dessins plus reconnaissables dans l'encyclopédie.", "More recognizable drawings in the encyclopedia.")],
      },
    ],
  },
  {
    date: "2026-12-11",
    title: b("Dawn of War IV arrive en bêta", "Dawn of War IV arrives in beta"),
    summary: b(
      "Choisis ta faction et progresse : les unités des Space Marines, des Orks, des Necrons et de l'Adeptus Mechanicus, les tier lists, les builds et les vidéos des créateurs.",
      "Pick your faction and improve: the units of the Space Marines, Orks, Necrons and Adeptus Mechanicus, tier lists, builds and creators' videos.",
    ),
    groups: [
      {
        title: b("Accueil", "Home"),
        items: [
          b("Les jeux sont rangés par famille : Age of Empires IV, Dawn of War IV et StarCraft II, puis Pokémon Champions, Heroes of the Storm, League of Legends et TFT, puis World of Warcraft.", "Games are now grouped by family: Age of Empires IV, Dawn of War IV and StarCraft II, then Pokémon Champions, Heroes of the Storm, League of Legends and TFT, then World of Warcraft."),
        ],
      },
      {
        title: b("Méta AoE IV", "AoE IV meta"),
        items: [
          b("Nouvelle page Timings d'âge : temps moyen de passage Féodal, Château et Impérial de chaque civ, par mode et par rang, avec les taux de victoire selon ton timing, les matchups et le monument féodal à choisir.", "New Age-up timings page: average Feudal, Castle and Imperial times of every civ, by mode and rank, with win rates by timing, matchups and the Feudal landmark to pick."),
          b("Nouvelle page Ladder : répartition des joueurs par rang (« 1200+ = top 12 % ») et taux de victoire et popularité de chaque civ à chaque niveau.", "New Ladder page: player distribution by rating (“1200+ = top 12%”) and each civ's win and pick rate at every level."),
        ],
      },
      {
        title: b("Analyse de partie", "Game analysis"),
        items: [
          b("Le tableau de fin de partie affiche maintenant le score d'impact (celui du MVP) de chaque joueur.", "The end-of-game table now shows each player's impact score (the MVP measure)."),
          b("Nouveau titre de fin de partie « Cav enjoyer » : plus de 90 % de cavalerie dans l'armée produite.", "New end-of-game title “Cav Enjoyer”: more than 90% cavalry in the army trained."),
          b("Méta AoE IV : filtres de rang cumulatifs partout avec leurs logos (Bronze + à Conquérant +, Conquérant IV à part) sur la tier list, les matchups, les timings d'âge, les compositions et Regarder ; cartes en français et regroupées en terrestres, hybrides et eau ; drapeaux dans le tableau des matchups et les sélecteurs de civilisation ; parties rapides retirées des statistiques.", "AoE IV meta: cumulative rank filters everywhere with their badges (Bronze + to Conqueror +, Conqueror IV apart) on the tier list, matchups, age-up timings, team compositions and Watch; maps in French and grouped into land, hybrid and water; flags in the matchup table and the civilization pickers; quick match left out of the stats."),
          b("Analyse de partie : Top 3 avec un conseil de pro sur chaque point ; courbe « Réserve » (ressources non dépensées) dans les scores ; passages d'âge en tableau lisible ; puces des rôles cliquables ; emblèmes des titres sans être le meilleur en pointillés ; textes d'aide superflus retirés.", "Game analysis: Top 3 with a pro tip on each point; a “Bank” curve (unspent resources) in the scores; age-ups in a readable table; clickable role chips; dashed emblems for titles that are not the best of the game; extra help texts removed."),
          b("Partie en cours : un petit bouton « Overlay » et une ligne d'attente discrète ; cartes adverses compactes (civ jouée, drapeau du pays, MMR, solo et équipe alignés avec 6 saisons passées, sans doublons) ; MMR moyen de la partie ; Plan de jeu réduit au % estimé ; « Contre eux » regroupé par civilisation adverse. Ma progression : courbe des points de classement solo et équipe de la saison.", "Live game: a small “Overlay” button and a quiet waiting line; compact opponent cards (civ played, country flag, MMR, solo and team aligned with 6 past seasons, no repeats); the game's average MMR; the game plan trimmed to the estimated %; “Against them” grouped per enemy civilization. My progress: ranking points curves, solo and team, this season."),
          b("Ma progression : une ligne discrète (victoires, note 1DIFF moyenne, impact moyen). Objectifs de la semaine refaits : un objectif éco et un objectif armée calés sur les gagnants de ton rang, réussis en 3 parties, « Ta semaine commence » le lundi, conseils de pros en une phrase. « Tes habitudes de jeu » se lisent sur toute la saison, avec la courbe de ta note 1DIFF et des graphiques plus lisibles (valeurs, dates, victoires en vert, défaites en rouge).", "My progress: one quiet line (wins, average 1DIFF rating, average impact). Weekly goals redone: one economy goal and one army goal set on the winners of your rank, met in 3 games, “Your week starts” on Mondays, pro tips in one sentence. “Your game habits” read the whole season, with your 1DIFF rating curve and clearer charts (values, dates, wins in green, losses in red)."),
          b("Ma progression : ton point fort et le point à travailler se lisent maintenant face aux gagnants de ton rang et de ton mode (villageois à 15:00, revenu, réserve, villageois perdus, combats) ; le passage en Féodal n'en fait plus partie. Les 4 encarts laissent place à une ligne (victoires, cote, civilisation), et le niveau suit les mêmes ligues que le reste du site.", "My progress: your strength and the point to work on are now read against the winners of your rank and mode (villagers at 15:00, income, bank, villagers lost, fights); the Feudal timing is no longer one of them. The 4 cards give way to one line (wins, rating, civilization), and the level follows the same leagues as the rest of the site."),
          b("Défi « Contres » du profil corrigé : les arbalétriers servent contre les unités lourdes, pas contre les archers (merci Martin).", "Profile “Counters” challenge fixed: crossbowmen are for heavy units, not archers."),
          b("Audit du simulateur AoE IV : les tirs en rafale comptent enfin chaque projectile (Zhuge Nu ×3, Akinji), et les armes d'appoint ne passent plus pour l'attaque normale (mur de lances, javelot du Donso, dague de la Garde du comte, armes des technologies uniques).", "AoE IV simulator audit: burst attacks now count every projectile (Zhuge Nu ×3, Akinji), and occasional weapons no longer pass for the normal attack (spearwall, Donso javelin, Earl's Guard dagger, unique-tech weapons)."),
          b("Simulateur de combat et matchups : la lance de charge (pagodes de fer, keshiks, cataphractes, samouraïs montés…) était comptée comme une attaque normale, ces cavaleries frappaient 4 à 5 fois trop fort. Corrigé : chevaliers royaux contre pagodes de fer, c'est désormais un combat serré.", "Combat simulator and matchups: the charge lance (iron pagodas, keshiks, cataphracts, mounted samurai…) was counted as a normal attack, so these cavalry units hit 4 to 5 times too hard. Fixed: royal knights against iron pagodas is now a close fight."),
          b("MVP : les villageois tués comptent maintenant à part, 100 chacun (leur coût plus la récolte qu'ils font perdre), et reviennent à celui qui les a tués : les raids sont mieux reconnus.", "MVP: villagers killed now count separately, 100 each (their cost plus the gathering they take away), credited to whoever killed them: raids get more credit."),
          b("Nouveau calcul du MVP, pensé pour le jeu en équipe : la valeur en ressources des unités adverses tuées (plus forte en début de partie, de ×2 à ×0,5 à 40 min), les bâtiments détruits et un peu de récolte. Un joueur qui ne fait que booster ne passe plus devant ceux qui ont fait les dégâts.", "New MVP calculation, built for team games: the resource value of enemy units killed (weighted higher early, from ×2 down to ×0.5 at 40 min), buildings destroyed and a little gathering. A player who only booms no longer overtakes those who did the damage."),
          b("Tableau de fin de partie : la colonne Impact montre aussi la part de chaque joueur dans l'impact de son équipe.", "End-of-game table: the Impact column also shows each player's share of their team's impact."),
          b("« Où vont les ressources » compte maintenant les unités tuées et perdues comme le tableau de fin de partie : plus d'écart entre les deux blocs.", "“Where resources go” now counts units killed and lost like the end-of-game table: no more gap between the two blocks."),
        ],
      },
      {
        title: b("Version anglaise", "English version"),
        items: [
          b("Les conseils de créateurs AoE IV, LoL et HotS ont maintenant leurs titres et le conseil du jour en anglais (les étapes détaillées restent en français pour l'instant).", "Creator tips for AoE IV, LoL and HotS now have English titles and the tip of the day (detailed steps stay in French for now)."),
        ],
      },
      {
        title: b("Retours", "Feedback"),
        items: [
          b("Un souci, une idée ? Écris-nous à feedbacks@onediff.app (lien en bas de chaque page) : tes retours nous aident à chasser les bugs.", "A problem, an idea? Write to feedbacks@onediff.app (link at the bottom of every page): your feedback helps us hunt down bugs."),
        ],
      },
      {
        title: b("TFT", "TFT"),
        items: [
          b("Simulateur TFT revu : le mana gagné en encaissant des coups, les champions qui lancent leur sort toutes les N attaques ou toutes les N secondes (Gnar, Jhin, Sona, Kennen), les soins et les projectiles mieux lus, et les objets comptent enfin leurs critiques, dégâts bonus, vie en pourcentage et vol de vie.", "TFT simulator reviewed: mana gained when hit, champions that cast every N attacks or every N seconds (Gnar, Jhin, Sona, Kennen), heals and projectiles read better, and items now count their crits, bonus damage, percent health and omnivamp."),
          b("Nouvelle page Regarder : les streams Teamfight Tactics en direct sur Twitch, en français et en anglais.", "New Watch page: Teamfight Tactics streams live on Twitch, in French and English."),
          b("Compétition : les 20 joueurs pros TFT qui ont le plus gagné en tournoi, avec leur pays et un lien vers leur fiche Liquipedia.", "Competition: the 20 TFT pros with the highest tournament earnings, with their country and a link to their Liquipedia page."),
        ],
      },
      {
        title: b("League of Legends · Mon profil, Regarder et compétition", "League of Legends · My profile, Watch and competition"),
        items: [
          b("Le menu Mon profil ouvre enfin tes pages : Mes parties, Partie en cours, Statistiques et Progression, avec ton premier compte Riot.", "The My profile menu now opens your pages: My games, Live game, Statistics and Progress, with your first Riot account."),
          b("Le menu LoL ne garde que l'utile : plus de match-ups, cartes, compositions ni arbre technologique, et une ligne Builds par champion.", "The LoL menu keeps what matters: no more match-ups, maps, compositions or tech tree, and a Builds line per champion."),
          b("Regarder : des pros qui streament, avec leur dernière partie analysée et le replay Twitch au bon moment quand il existe.", "Watch: streaming pros, with their latest game analysed and the Twitch replay at the right moment when there is one."),
          b("Compétition : la liste des joueurs pro les plus actifs et un accès direct à la tier list pro.", "Competition: the list of the most active pro players and a direct link to the pro tier list."),
        ],
      },
      {
        title: b("Accès et compte", "Access and account"),
        items: [
          b("1DIFF est ouvert à tous : plus besoin d'invitation. Seuls League of Legends et TFT demandent de se connecter (compte gratuit).", "1DIFF is open to everyone: no invitation needed. Only League of Legends and TFT ask you to sign in (free account)."),
          b("Quand tu es connecté, l'en-tête te le montre toujours (profil, 1Coins, menu du compte) au lieu d'afficher « Se connecter ».", "When you are signed in, the header always shows it (profile, 1Coins, account menu) instead of \"Sign in\"."),
        ],
      },
      {
        title: b("Pronostics", "Predictions"),
        items: [
          b("La page Pronostics a maintenant ses sous-menus (Matchs, Classement, Mes pronostics), et le classement est un seul tableau avec les points et les 1Coins. Chaque joueur ayant voté y apparaît, même avant la fin de son premier match.", "The Predictions page now has sub-menus (Matches, Ranking, My predictions), and the ranking is a single table with points and 1Coins. Every player who has voted shows up, even before their first match ends."),
        ],
      },
      {
        title: b("Menus", "Menus"),
        items: [
          b("Tous les jeux ont maintenant les mêmes onglets et sous-menus qu'Age of Empires IV (Mon profil, Méta, Apprendre, Outils, Compétition).", "Every game now has the same tabs and sub-menus as Age of Empires IV (My profile, Meta, Learn, Tools, Competition)."),
        ],
      },
      {
        title: b("Age of Empires IV", "Age of Empires IV"),
        items: [
          b("« Mes parties » t'amène maintenant directement à la liste de tes parties, et non plus sur ton profil ou ton compte.", "\"My games\" now takes you straight to your list of games, no longer to your profile or account."),
        ],
      },
      {
        title: b("Vidéos", "Videos"),
        items: [
          b("Trois nouvelles chaînes suivies : SplashPlate (Pokémon Champions), Chuckfrancis (AoE IV, en français) et RTS Papercut (AoE IV et Dawn of War IV).", "Three more channels followed: SplashPlate (Pokémon Champions), Chuckfrancis (AoE IV, in French) and RTS Papercut (AoE IV and Dawn of War IV)."),
        ],
      },
      {
        title: b("Compte", "Account"),
        items: [
          b("Une fois connecté, ton profil s'affiche tout de suite dans l'en-tête, sans avoir à recharger la page.", "Once signed in, your profile shows in the header right away, no page reload needed."),
        ],
      },
      {
        title: b("Pronostics", "Predictions"),
        items: [
          b("Le classement 1DIFF s'affiche beaucoup plus vite : la page n'attend plus la mise à jour des résultats avant de s'ouvrir.", "The 1DIFF ranking opens much faster: the page no longer waits for results to refresh before showing."),
        ],
      },
      {
        title: b("Dawn of War IV, visuels et vidéos", "Dawn of War IV, artwork and videos"),
        items: [
          b("Le nombre de joueurs de Dawn of War IV sur Steam, en direct, sur la page d'accueil du jeu.", "The live number of Dawn of War IV players on Steam, on the game's home page."),
          b("La bande-annonce officielle de chaque faction, à lire depuis la page de l'encyclopédie.", "The official trailer of each faction, playable from the encyclopedia page."),
          b("Les chiffres des unités, commandants et bâtiments (PV, armure, coût, population, dégâts par seconde, temps de production) viennent maintenant de metabot.gg, lus dans les fichiers du jeu.", "Unit, commander and building figures (hit points, armour, cost, population, damage per second, build time) now come from metabot.gg, read from the game files."),
          b("Un visuel dessiné par 1DIFF sur chaque carte et chaque fiche de l'encyclopédie.", "Artwork drawn by 1DIFF on every encyclopedia card and page."),
          b("Les vidéos de Marinelord, AlphaCast, VortiX, Bidal, zuka, Turin et d'autres, avec uniquement leurs vidéos Dawn of War IV.", "Videos from Marinelord, AlphaCast, VortiX, Bidal, zuka, Turin and more, with only their Dawn of War IV videos."),
        ],
      },
      {
        title: b("League of Legends · conseils de coachs", "League of Legends · coaching tips"),
        items: [
          b("L'analyse de partie ajoute un conseil tiré de vidéos de coachs, adapté à ta partie (victoire, défaite, morts, farm), reformulé en français et en anglais.", "The game analysis adds a tip learned from coaching videos, matched to your game (win, loss, deaths, farm), reworded in French and English."),
        ],
      },
      {
        title: b("League of Legends · vitesse", "League of Legends · speed"),
        items: [
          b("Les profils LoL et l'onglet Regarder se chargent plus vite : les parties déjà vues sont lues en une fois et le classement des meilleurs est gardé dix minutes.", "LoL profiles and the Watch tab load faster: games already seen are read in one go and the top ladder is kept for ten minutes."),
        ],
      },
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("La page Méta et la tier list s'appuient aussi sur les équipes des derniers tournois Limitless, avec le taux de victoire de chaque Pokémon.", "The Meta page and the tier list also use the teams of the latest Limitless tournaments, with each Pokémon's win rate."),
          b("Importer un combat : colle un replay ou un log Pokémon Showdown dans Mes résultats pour obtenir le même bilan et les mêmes conseils qu'après un combat sur 1DIFF, et vois les conseils qui reviennent dans tes derniers combats.", "Import a battle: paste a Pokémon Showdown replay or log in My results to get the same review and tips as after a battle on 1DIFF, and see the tips that keep coming back in your latest battles."),
          b("Le constructeur vérifie ton équipe (espèces, objets, attaques, talents, points), compare la vitesse de chaque Pokémon aux plus joués et crée un lien à envoyer à un ami.", "The builder checks your team (species, items, attacks, abilities, points), compares each Pokémon's Speed with the most played ones and creates a link to send to a friend."),
          b("Une page Vitesses : la vitesse des Pokémon les plus joués avec 0 point, 32 points, une nature de vitesse ou un Mouchoir Choix, avec Vent Arrière et ta propre vitesse pour voir qui tu dépasses.", "A Speed page: the Speed of the most played Pokémon with 0 points, 32 points, a Speed nature or a Choice Scarf, with Tailwind and your own Speed to see who you outrun."),
          b("Le simulateur donne la chance exacte de mettre KO en 2 coups.", "The simulator gives the exact chance of a 2-hit KO."),
          b("Mes résultats : tape ton pseudo Limitless pour retrouver tes tournois, tes scores et tes équipes.", "My results: type your Limitless username to find your tournaments, scores and teams."),
          b("Chaque tournoi montre ses Pokémon les plus joués et sa phase finale, et chaque équipe s'ouvre dans le constructeur.", "Each tournament shows its most played Pokémon and its top cut, and each team opens in the builder."),
          b("La page Méta montre les ouvertures (leads) les plus jouées et leur taux de victoire, lues dans les replays publics Showdown du règlement actuel.", "The Meta page shows the most played leads and their win rate, read from public Showdown replays of the current regulation."),
          b("Le combat d'équipe démarre plus vite : le moteur se charge pendant que tu choisis les équipes.", "The team battle starts faster: the engine loads while you pick the teams."),
        ],
      },
      {
        title: b("Dawn of War IV", "Dawn of War IV"),
        items: [
          b("Une vraie encyclopédie : 52 unités, 11 commandants et 40 bâtiments des 4 factions, avec PV, armure, coût, armes, forces, faiblesses et l’avis sourcé des créateurs. Filtre par rôle, bâtiment ou coût, et chaque fiche indique la version du jeu : les chiffres de la bêta sont marqués pour que tu saches quoi vérifier.", "A real encyclopedia: 52 units, 11 commanders and 40 buildings across the 4 factions, with HP, armor, cost, weapons, strengths, weaknesses and the sourced opinion of creators. Filter by role, building or cost, and each page shows the game version: beta numbers are flagged so you know what to double-check."),
          b("Les tier lists des créateurs et des builds pas à pas pour chaque faction.", "Creator tier lists and step-by-step builds for each faction."),
          b("Une page Vidéos en français et en anglais, et la recherche du site qui connaît les unités.", "A Videos page in French and English, and a site search that knows the units."),
        ],
      },
      {
        title: b("League of Legends · stats des champions", "League of Legends · champion stats"),
        items: [
          b("Chaque fiche champion affiche les runes, les objets finis et les face-à-face de la lane les plus joués, avec leur taux de victoire, calculés par 1DIFF sur les parties classées (Émeraude et plus). Les chiffres s'affinent chaque nuit.", "Every champion page shows the most played runes, finished items and lane matchups with their win rate, counted by 1DIFF from ranked games (Emerald and above). Numbers get sharper every night."),
        ],
      },
      {
        title: b("League of Legends · conseils", "League of Legends · advice"),
        items: [
          b("Sur l'analyse d'une partie, des conseils de coachs choisis selon ta partie : points de rupture, règle du .5 sur les objets, garder ses options. Ils citent leur source et n'entrent pas dans ta note.", "On a game analysis, coaches' advice picked for your game: breakpoints, the .5 item rule, keeping your options open. They cite their source and do not enter your score."),
        ],
      },
      {
        title: b("WoW", "WoW"),
        items: [
          b("WoW Forever : les guildes arrivent. Cherche une guilde par son nom et vois chaque membre avec sa classe, sa race, sa faction et son grade ; le menu Moi donne accès aux guildes comme sur Retail.", "WoW Forever: guilds are here. Search a guild by name and see each member with class, race, faction and rank; the Me menu leads to guilds just like on Retail."),
          b("Méta JcJ : le classement affiche les 10 premiers joueurs avec un lien pour voir les 50, et la page se charge plus vite.", "PvP Meta: the ladder shows the top 10 players with a link to see all 50, and the page loads faster."),
          b("Builds des meilleurs joueurs : jusqu'à 3 enchantements par emplacement avec leur barre d'usage, 8 gemmes les plus portées, et la fiche personnage charge elle aussi les textes de talents au toucher.", "Top players' builds: up to 3 enchants per slot with usage bars, the 8 most worn gems, and the character sheet also loads talent texts on tap."),
          b("Les pages WoW se chargent de façon plus fiable : quand beaucoup de pages sont ouvertes en même temps, les appels à Blizzard, Raider.io et Warcraft Logs sont étalés et repris en cas de refus, au lieu de laisser des objets ou des blocs vides.", "WoW pages load more reliably: when many pages are opened at once, calls to Blizzard, Raider.io and Warcraft Logs are spread out and retried when refused, instead of leaving items or blocks empty."),
        ],
      },
      {
        title: b("Age of Empires IV : MVP et titres", "Age of Empires IV: MVP and titles"),
        items: [
          b("Le MVP lisse les villageois tués : 4 points pour chacun des 10 premiers, puis 2 points. Un seul gros raid ne suffit plus à décider seul.", "The MVP smooths villagers killed: 4 points for each of the first 10, then 2. One huge raid can no longer decide it alone."),
          b("Nouveau titre « L'agresseur » : pour la meilleure pression avant 14:00 (raids, bâtiments détruits, unités tuées, villageois empêchés de sortir). Il met en avant l'agression féodale sans toucher au MVP.", "New title “The Aggressor”: for the most pressure before 14:00 (raids, buildings destroyed, units killed, villagers kept from coming out). It shines a light on Feudal aggression without changing the MVP."),
        ],
      },
      {
        title: b("Site", "Site"),
        items: [
          b("1DIFF affiche un badge BETA à côté du logo, sur ordinateur, téléphone et appli.", "1DIFF shows a BETA badge next to the logo, on computer, phone and app."),
          b("Création de compte et connexion réparées sur la page de la bêta fermée.", "Account creation and sign-in fixed on the closed beta page."),
        ],
      },
      {
        title: b("Age of Empires IV : Regarder", "Age of Empires IV: Watch"),
        items: [
          b("Plus de parties de créateurs ouvrent directement la vidéo au bon moment (chaînes YouTube de Jeando, MarineLorD, DeMu, Beastyqt, Elyona et Corvinus ajoutées), et les liens s'ouvrent dans un nouvel onglet.", "More creator games open the video at the right moment (YouTube channels of Jeando, MarineLorD, DeMu, Beastyqt, Elyona and Corvinus added), and links open in a new tab."),
        ],
      },
      {
        title: b("Age of Empires IV : téléphone", "Age of Empires IV: phone"),
        items: [
          b("Le résumé d'une partie dépliée tient sur un écran de téléphone : un bloc par joueur avec son nom en entier, ses rangs et ses chiffres sans coupure. L'explication de la note 1DIFF reste toujours dans l'écran.", "The expanded game summary fits a phone screen: one block per player with the full name, ranks and figures never cut off. The 1DIFF rating explanation always stays on screen."),
          b("Analyse de partie : le graphique de répartition des ressources (armée, économie, non dépensé) est de nouveau visible sous le tableau de fin de partie, sans ouvrir les stats avancées.", "Game analysis: the resource split chart (army, economy, unspent) is visible again under the end-of-game table, without opening the advanced stats."),
          b("Répartition des ressources : toutes les unités (villageois, moines, machines de siège, bateaux) sont maintenant comptées avec leur coût, et le « non dépensé » est ce qui restait vraiment en réserve. La part « bâtiments, technos » n'est plus gonflée.", "Resource split: every unit (villagers, monks, siege, boats) is now counted with its cost, and “unspent” is what was really left in the bank. The “buildings, techs” share is no longer inflated."),
          b("Les valeurs perdues, courbes et aperçus de partie utilisent les mêmes coûts complets : les chiffres restent cohérents d'un écran à l'autre.", "Lost values, curves and game previews use the same full costs, so figures stay consistent from one screen to the next."),
        ],
      },
      {
        title: b("League of Legends et TFT", "League of Legends and TFT"),
        items: [
          b("Tier list solo LoL par rang : choisis Bronze+, Or+, Diamant+… jusqu'à Challenger+.", "LoL solo tier list by rank: pick Bronze+, Gold+, Diamond+… up to Challenger+."),
          b("Historique des rangs : ton rang est gardé à chaque visite, avec ton meilleur rang atteint.", "Rank history: your rank is saved at each visit, with the best rank you reached."),
          b("Nouvel onglet Regarder (LoL) : les meilleurs joueurs du serveur et leur dernière partie, à analyser.", "New Watch tab (LoL): the server's best players and their latest game, ready to analyze."),
          b("TFT : recherche de joueurs, rangs, parties dépliables avec compo, traits, augments et conseils.", "TFT: player search, ranks, collapsible games with comp, traits, augments and tips."),
          b("Chaque partie LoL a maintenant une flèche qui ouvre directement l'analyse, des titres (le boucher, le savant, l'insaisissable…) et le rang des 10 joueurs.", "Every LoL game now has an arrow that opens the analysis directly, titles (the butcher, the scholar, the untouchable…) and the rank of all 10 players."),
          b("Mes comptes LoL cumulés : historique des rangs et parties de tous tes comptes mélangés.", "My combined LoL accounts: rank history and games of all your accounts mixed."),
          b("E-sport LoL : la région ou le pays de chaque tournoi, et les logos d'équipes sur la page Pronostics.", "LoL esports: the region or country of each tournament, and team logos on the Predictions page."),
          b("Mon profil LoL et TFT : tes comptes, ton rang et tes dernières parties au même endroit ; accueil TFT avec tes dernières parties.", "My LoL and TFT profile: your accounts, rank and latest games in one place; TFT home with your latest games."),
        ],
      },
      {
        title: b("League of Legends", "League of Legends"),
        items: [
          b("Recherche avec suggestions de Riot ID, tes comptes et favoris en tête (aussi dans la recherche générale).", "Search with Riot ID suggestions, your accounts and favourites first (also in the general search)."),
          b("Profil : rangs avec leurs emblèmes, filtres solo/duo, flex, normale, aveugle, ARAM et Arena, parties pliables avec les stats clés.", "Profile: ranks with emblems, filters for solo/duo, flex, draft, blind, ARAM and Arena, collapsible games with key stats."),
          b("Analyse complète de chaque partie : note 1DIFF, axes, conseils, comparaison des équipes, MVP et ACE.", "Full analysis of every game: 1DIFF score, axes, tips, team comparison, MVP and ACE."),
          b("Statistiques cumulées de tous tes comptes LoL, et accueil avec tes 4 dernières parties.", "Combined stats of all your LoL accounts, and a home with your 4 latest games."),
          b("Mon compte : AoE IV, LoL et TFT ont chacun leur bloc, cliquable vers le bon profil.", "My account: AoE IV, LoL and TFT each get their own block, linking to the right profile."),
        ],
      },
      {
        title: b("WoW", "WoW"),
        items: [
          b("L'arbre « Talents les plus joués » sépare maintenant l'arbre de classe et l'arbre de spécialisation : plus de trous, plus de défilement à n'en plus finir.", "The “Most played talents” tree now splits the class tree from the spec tree: no more gaps or endless sideways scrolling."),
          b("« Talents les plus joués » prend le même dessin que ta fiche perso : arbre du jeu avec liens entre talents, talents rarement pris en grisé, et le pourcentage des meilleurs joueurs sur chaque talent.", "“Most played talents” now uses the same drawing as your character sheet: the game's tree with links between talents, rarely taken talents greyed out, and the share of the best players on each talent."),
          b("Les fiches de personnage WoW s'affichent par morceaux : l'en-tête et le Mythique+ arrivent d'abord, l'équipement, les talents, le JcJ et Warcraft Logs suivent sans bloquer la page.", "WoW character sheets now load in pieces: the header and Mythic+ come first, gear, talents, PvP and Warcraft Logs follow without blocking the page."),
          b("Quand tu ouvres la fiche d'un autre joueur, l'onglet « Moi » ne s'allume plus : tu restes là où tu étais.", "When you open another player's sheet, the “Me” tab no longer lights up: you stay where you were."),
        ],
      },
      {
        title: b("Age of Empires IV : accueil et Regarder", "Age of Empires IV: home and Watch"),
        items: [
          b("Sur l'accueil, la note 1DIFF d'une partie affiche de nouveau son explication au survol : elle était cachée par le cadre de la carte.", "On the home page, a game's 1DIFF rating shows its explanation on hover again: the tile's frame was hiding it."),
          b("« Regarder » s'ouvre plus vite : la dernière liste s'affiche tout de suite et se met à jour en arrière-plan, et les parties arrivent par paquets avec un bouton « Voir plus ».", "\"Watch\" opens faster: the last list shows at once and refreshes in the background, and games come in batches with a \"Show more\" button."),
        ],
      },
      {
        title: b("Profil", "Profile"),
        items: [
          b("Un séparateur par jeu dans « Mes niveaux ».", "A divider per game in “My levels”."),
          b("WoW : liste de tous tes personnages, avec spé, niveau d'objet, cote M+ et meilleure cote PvP pour tes personnages principaux.", "WoW: a list of all your characters, with spec, item level, M+ score and best PvP rating for your main characters."),
        ],
      },
      {
        title: b("StarCraft II", "StarCraft II"),
        items: [
          b("Tes personnages sont retrouvés grâce à ton BattleTag.", "Your characters are found through your BattleTag."),
          b("Étoile de favori instantanée, favoris proposés dans la recherche.", "Instant favorite star, favorites offered in the search."),
          b("Le classement peut se limiter aux joueurs pros.", "The ladder can be limited to pro players."),
        ],
      },
      {
        title: b("League of Legends", "League of Legends"),
        items: [
          b("Le MVP est maintenant celui qui a le plus pesé sur la partie (combats, objectifs, soutien), pas forcément la meilleure note : un support peut le devenir.", "The MVP is now the player who weighed most on the game (fights, objectives, support), not always the best score: a support can win it."),
          b("Deux nouveaux titres : le chasseur d'objectifs et le chef d'orchestre.", "Two new titles: the objective hunter and the conductor."),
          b("Ton rang solo affiche une estimation de ta place parmi les joueurs classés (≈ Top 11,5 %).", "Your solo rank shows an estimate of your place among ranked players (≈ Top 11.5%)."),
          b("Ton historique de rang se remplit chaque nuit pour les comptes suivis, même sans visite.", "Your rank history now fills every night for followed accounts, even without a visit."),
          b("Les parties déjà vues sont gardées : les profils se chargent plus vite et le site ménage la limite de Riot.", "Games you already saw are kept: profiles load faster and the site respects Riot's limit."),
        ],
      },
      {
        title: b("League of Legends · en direct", "League of Legends · live"),
        items: [
          b("Partie en direct : depuis un profil, vois la partie d'un joueur en cours avec les 10 champions, les équipes, les bans et le rang de chacun.", "Live game: from a profile, see a player's game in progress with the 10 champions, the teams, the bans and everyone's rank."),
        ],
      },
      {
        title: b("Age of Empires IV : simulateur de combat", "Age of Empires IV: combat simulator"),
        items: [
          b("Le simulateur est refait : plusieurs types d'unités par armée, âge, forge et posture (attaque, harcèlement, charge) pour chacune.", "The simulator is rebuilt: several unit types per army, with age, blacksmith and stance (attack, kite, charge) for each."),
          b("Tu choisis la distance de départ, puis tu regardes le combat sur un champ de bataille : tirs, pertes en direct, vitesse 1×, 2× ou 4× et rejeu.", "You pick the starting distance, then watch the fight on a battlefield: shots, live losses, 1×, 2× or 4× speed and replay."),
        ],
      },
      {
        title: b("Age of Empires IV : en jeu", "Age of Empires IV: in game"),
        items: [
          b("Les pages de build ont un minuteur : lance le chrono avec la partie, chaque étape s'affiche (et se lit à voix haute) au bon moment, avec vitesse de jeu 1×, 1,5× ou 2×.", "Build pages have a timer: start the clock with the game and each step shows (and is read aloud) at the right moment, at 1×, 1.5× or 2× game speed."),
          b("Nouveau titre dans l'analyse de partie : « Secret MVP » pour le joueur de l'équipe perdante dont l'impact dépasse celui de tous les joueurs de l'équipe gagnante.", "New title in the game analysis: “Secret MVP” for the player on the losing team whose impact is higher than every player on the winning team."),
          b("L'overlay marche aussi en partie rapide et en équipe (2 contre 2 à 4 contre 4) : ton rôle dans l'équipe, et un conseil qui tient compte de toutes les civilisations d'en face.", "The overlay also works in quick match and team games (2v2 to 4v4): your role in the team, and advice that takes every opposing civilization into account."),
          b("Un conseil du jour sur l'accueil AoE IV, tiré des vidéos de créateurs : pour une des civilisations que tu joues, à ton niveau, avec le lien vers la vidéo. Il change chaque jour.", "A tip of the day on the AoE IV home, from creator videos: for one of the civilizations you play, at your level, with a link to the video. It changes every day."),
          b("Les conseils de 84 vidéos de créateurs AoE IV (Valdy, Jeando, Palissade, Cabane…) alimentent « Ce que disent les pros » dans l'analyse de partie et l'overlay : contre la civilisation d'en face, pour ce que tu dois travailler, avec le lien vers la vidéo. Dans l'overlay, un rappel change toutes les 90 secondes.", "Tips from 84 AoE IV creator videos (Valdy, Jeando, Palissade, Cabane…) now feed “What the pros say” in the game analysis and the overlay: against the opposing civilization, for what you should work on, with a link to the video. In the overlay, a reminder changes every 90 seconds."),
          b("L'overlay de la partie en cours s'ouvre maintenant en mode compact : le chrono, ce que tu fais maintenant et l'objectif suivant avec le temps qu'il reste. Deux boutons : « Build order » (le build conseillé contre la civilisation d'en face, étape par étape avec les villageois par ressource, jusqu'à 12 minutes) et « Plan d'action » (qui prend le relais tout seul après 12 minutes) avec un conseil 1DIFF en 1 contre 1 : le taux de victoire du match-up, le passage en Féodal qui gagne le plus et le plan des meilleurs joueurs, puis les unités à faire. Un bouton l'agrandit pour retrouver le plan complet et les adversaires, et le bouton Overlay est visible même sans partie.", "The live-game overlay now opens in a compact mode: the clock, what you do now and the next goal with the time left. Two buttons: “Build order” (the build suggested against the opposing civilization, step by step with villagers per resource, up to 12 minutes) and “Game plan” (which takes over by itself after 12 minutes) with a 1DIFF advice in 1v1: the match-up win rate, the Feudal landmark that wins the most and the strong players' plan, then the units to make. A button expands it for the full plan and opponents, and the Overlay button shows even without a game."),
          b("Une petite fenêtre flottante reste au-dessus du jeu (Chrome ou Edge, AoE IV en plein écran fenêtré) : pour le build, avec le chrono, et pour la partie en cours, avec ton plan par âge et tes adversaires.", "A small floating window stays above the game (Chrome or Edge, AoE IV in borderless windowed mode): for a build, with the clock, and for the live game, with your plan by age and your opponents."),
        ],
      },
      {
        title: b("Age of Empires IV : statistiques", "Age of Empires IV: statistics"),
        items: [
          b("Nouveau bilan de tes dernières parties : ta note 1DIFF moyenne, sa tendance, tes axes du plus à travailler au plus solide, et un défi pour ta prochaine partie.", "New recap of your latest games: your average 1DIFF rating, its trend, your axes from the one to work on to the strongest, and a challenge for your next game."),
          b("Tes rivaux : les adversaires croisés plusieurs fois, avec ton bilan contre eux et un lien pour te comparer.", "Your rivals: opponents you have faced more than once, with your record against them and a link to compare yourselves."),
        ],
      },
      {
        title: b("League of Legends · conseils", "League of Legends · advice"),
        items: [
          b("Sur l'analyse d'une partie, des conseils de coachs choisis selon ta partie : points de rupture, règle du .5 sur les objets, garder ses options. Ils citent leur source et n'entrent pas dans ta note.", "On a game analysis, coaches' advice picked for your game: breakpoints, the .5 item rule, keeping your options open. They cite their source and do not enter your score."),
        ],
      },
      {
        title: b("TFT", "TFT"),
        items: [
          b("TFT n'affiche plus « patch 16.23 », le numéro de League of Legends, qui ne correspond pas au patch de TFT : seul le set (19) est indiqué.", "TFT no longer shows “patch 16.23”, the League of Legends number, which is not TFT's patch: only the set (19) is shown."),
        ],
      },
      {
        title: b("WoW", "WoW"),
        items: [
          b("Les pages Méta JcJ et Builds sont bien plus légères : les textes des talents ne se chargent qu'au toucher d'un talent, la page arrive plus vite, surtout sur téléphone.", "The PvP Meta and Builds pages are much lighter: talent texts only load when you tap a talent, so the page arrives faster, especially on phones."),
        ],
      },
    ],
  },
  {
    date: "2026-12-10",
    title: b("WoW : choisis ta spé, puis Mythique+ ou PvP", "WoW: pick your spec, then Mythic+ or PvP"),
    summary: b(
      "Tu choisis ta classe et ta spé, puis tu décides : Mythique+ ou PvP. Les menus séparent clairement PvE et PvP, la page PvP affiche toujours des joueurs, et chaque talent montre son pourcentage d'usage.",
      "You pick your class and spec, then decide: Mythic+ or PvP. Menus now split PvE and PvP clearly, the PvP page always shows players, and every talent shows its usage percentage.",
    ),
    groups: [
      {
        title: b("League of Legends", "League of Legends"),
        items: [
          b("Recherche de joueur et profil LoL disponibles : retrouve ton rang et tes dernières parties.", "LoL player search and profiles are live: find your rank and latest games."),
          b("Pronostics LoL : plus de matchs et plus de ligues (LCK, LPL, LCS, CBLOL, LFL…).", "LoL predictions: more matches and more leagues (LCK, LPL, LCS, CBLOL, LFL…)."),
        ],
      },
      {
        title: b("AoE IV", "AoE IV"),
        items: [
          b("Fiche d'un joueur pro : si Liquipedia est lent ou indisponible, on garde la dernière fiche connue, ou au moins ses parties classées et ses civilisations en tournoi.", "Pro player page: when Liquipedia is slow or down, we keep the last known sheet, or at least their ranked games and tournament civilizations."),
        ],
      },
      {
        title: b("TFT", "TFT"),
        items: [
          b("Tes équipes TFT suivent ton compte 1DIFF : retrouve-les sur tous tes appareils, celles déjà gardées dans ton navigateur sont reprises toutes seules.", "Your TFT teams follow your 1DIFF account: find them on every device, and the ones already kept in your browser are picked up automatically."),
          b("Constructeur d'équipe : ajoute des emblèmes (jusqu'à 4) pour voir les paliers de traits qu'ils débloquent ; ils sont aussi dans le lien partagé.", "Team builder: add emblems (up to 4) to see the trait tiers they unlock; they are in the shared link too."),
          b("Simulateur : les sorts à projectiles multiples (Ahri, Jinx) lancent le bon nombre de projectiles.", "Simulator: spells with several projectiles (Ahri, Jinx) now fire the right number."),
          b("Pages du set plus rapides : les données du set sont gardées en mémoire plusieurs jours au lieu de quelques heures.", "Faster set pages: the set data is kept in memory for days instead of a few hours."),
          b("Simulateur de combat : un tableau des dégâts par champion s'affiche pendant le combat, se met à jour en direct (dégâts, subis, soins, boucliers, sorts) et reste après le combat.", "Combat simulator: a per-champion damage table shows during the fight, updates live (damage, taken, healing, shields, casts) and stays after the fight."),
          b("Simulateur de combat : un clic sur une unité la sélectionne pour régler ses étoiles et ses objets, sans plus d'échange accidentel. Pour intervertir deux unités, glisse-en une sur l'autre.", "Combat simulator: a click on a unit selects it to set its stars and items, with no more accidental swaps. To swap two units, drag one onto the other."),
        ],
      },
      {
        title: b("WoW", "WoW"),
        items: [
          b("Une page entre la spé et les tops : Mythique+ d'un côté, PvP de l'autre (Solo, 2v2, 3v3, Blitz, RBG).", "A page between the spec and the tops: Mythic+ on one side, PvP on the other (Solo, 2v2, 3v3, Blitz, RBG)."),
          b("Menu Méta séparé en PvE (Méta, Top par spé, Tier list M+, Routes) et PvP (Méta, Top par spé, Tier list).", "Meta menu split into PvE (Meta, Top by spec, M+ tier list, Routes) and PvP (Meta, Top by spec, Tier list)."),
          b("PvP : plus de spé qui change toute seule, des joueurs toujours affichés (repli sur le Solo Shuffle avec une note) et un chargement plus rapide : la liste arrive d'abord, le build ensuite.", "PvP: no more spec switching by itself, players always shown (falls back to Solo Shuffle with a note) and faster loading: the list comes first, the build after."),
          b("Talents : le pourcentage d'usage est écrit sur chaque talent (PvE et PvP) et l'image du survol n'est plus étirée.", "Talents: the usage percentage is written on each talent (PvE and PvP) and the hover image is no longer stretched."),
          b("L'accueil WoW ne parle plus de WoW Forever.", "The WoW home no longer mentions WoW Forever."),
        ],
      },
      {
        title: b("WoW Forever", "WoW Forever"),
        items: [
          b("Accueil : tes favoris, les personnages déjà consultés et des vidéos de guides (donjons, raids, PvP).", "Home: your favorites, characters already looked up and guide videos (dungeons, raids, PvP)."),
          b("La recherche propose d'abord tes favoris, puis ton historique.", "Search suggests your favorites first, then your history."),
          b("Guides : vidéos Forever triées par donjons, raids et PvP, depuis les chaînes déjà suivies.", "Guides: Forever videos sorted by dungeons, raids and PvP, from the channels already followed."),
        ],
      },
      {
        title: b("Age of Empires IV", "Age of Empires IV"),
        items: [
          b("Tier list des pros : une civ très choisie, bannie ou snipée mais peu jouée (les Vikings) n'est plus sous-estimée : l'intérêt dans les drafts pèse 45 % du classement.", "Pro tier list: a civ that is picked, banned or sniped a lot but rarely played (the Vikings) is no longer underrated: draft interest weighs 45% of the ranking."),
          b("Fiche d'un pro : ses civilisations jouées dans les derniers grands tournois, avec son taux de victoire par civ.", "Pro page: the civilizations they played in the latest big tournaments, with their win rate per civ."),
          b("Menu Apprendre : Patchs, Vidéos, Arbre technologique, Builds, Encyclopédie puis Meilleures parties. Le menu Outils ouvre la page de tous les outils.", "Learn menu: Patches, Videos, Tech tree, Builds, Encyclopedia, then Best games. The Tools menu opens the page with every tool."),
          b("Historique des parties : plus d'icônes d'unités affichées (variantes d'âge, nouvelles civs).", "Game history: more unit icons shown (age variants, new civs)."),
        ],
      },
      {
        title: b("Teamfight Tactics", "Teamfight Tactics"),
        items: [
          b("Simulateur : glisse un champion de la liste vers une case, déplace les unités par glisser-déposer, ou glisse une unité sur une autre pour les intervertir (au toucher : une unité puis une autre).", "Simulator: drag a champion from the list onto a hex, move units by drag and drop, or drop a unit on another to swap them (on touch: tap one unit, then another)."),
          b("Objets : les composants se portent seuls, et les objets adaptés au champion (sorts, attaque ou tank) apparaissent en premier.", "Items: components can be worn alone, and the items that suit the champion (spells, attacks or tank) come first."),
          b("Les traits de chaque champion s'affichent en petites icônes, dans la liste et sur le plateau.", "Each champion's traits show as small icons, in the list and on the board."),
        ],
      },
      {
        title: b("Heroes of the Storm", "Heroes of the Storm"),
        items: [
          b("Accueil : chaque héros a son portrait à côté de son nom, pour choisir d'un coup d'œil.", "Home: every hero has a portrait next to the name, to pick at a glance."),
          b("Fiche héros : chaque talent et chaque sort affiche l'icône du sort qu'il améliore.", "Hero page: every talent and ability shows the icon of the ability it improves."),
          b("Cartes : chaque champ de bataille a sa vignette colorée et son pictogramme.", "Maps: every battleground has its own coloured card and pictogram."),
        ],
      },
      {
        title: b("Tout le site", "Whole site"),
        items: [
          b("Recherche d'accueil : joueurs AoE IV, StarCraft II et WoW, unités AoE IV, champions LoL, TFT, héros HotS et Pokémon.", "Home search: AoE IV, StarCraft II and WoW players, AoE IV units, LoL champions, TFT, HotS heroes and Pokémon."),
          b("Les jeux pas encore ouverts ne sont plus listés. Battle.net est proposé avec Steam pour relier tes comptes.", "Games that are not open yet are no longer listed. Battle.net now sits next to Steam to link your accounts."),
          b("Pied de page rangé : « Soutenir 1DIFF » en évidence (Ko-fi), liens vers confidentialité, notes de version, sources et mentions.", "Tidier footer: “Support 1DIFF” stands out (Ko-fi), with links to privacy, release notes, sources and notices."),
          b("Vidéos : le filtre par civilisation ne garde que les vidéos vraiment consacrées à cette civ, le filtre « tier list » reconnaît plus de titres, et les patch notes et analyses de patch passent dans « Actualité ».", "Videos: the civilization filter keeps only videos really about that civ, the “tier list” filter recognises more titles, and patch notes and patch analyses now sit under “News”."),
          b("Sur téléphone, un bouton rond de recherche reste accessible en bas à droite de chaque page.", "On phones, a round search button stays within reach at the bottom right of every page."),
          b("Changer de langue (FR/EN) garde maintenant le mode jour ou nuit choisi.", "Switching language (FR/EN) now keeps the day or night mode you chose."),
          b("Pronostics : la liste ne montre plus que les jeux disponibles.", "Predictions: the list only shows available games."),
          b("Adresse de contact dans le pied de page et sur la page d'accueil fermée.", "Contact address in the footer and on the closed page."),
          b("Une page de remerciement pour les donateurs.", "A thank-you page for donors."),
          b("Lien « Soutenir 1DIFF » : un don libre, sans contrepartie, qui aide à couvrir les frais.", "A “Support 1DIFF” link: a free donation, nothing in return, that helps cover the costs."),
        ],
      },
    ],
  },
  {
    date: "2026-12-09",
    title: b("AoE IV : une analyse calibrée sur 1 832 vraies parties", "AoE IV: an analysis tuned on 1,832 real games"),
    summary: b(
      "On a passé 1 832 parties classées du patch 17.1, de Bronze à Conquérant et du 1v1 au 4v4, dans l'analyse de 1DIFF : les conseils visent mieux et tu vois ce que font ceux qui gagnent à ton rang.",
      "We ran 1,832 ranked games of patch 17.1, from Bronze to Conqueror and 1v1 to 4v4, through the 1DIFF analysis: the advice hits closer and you see what winners do at your rank.",
    ),
    groups: [
      {
        title: b("AoE IV : Regarder", "AoE IV: Watch"),
        items: [
          b("Beastyqt, Chuckfrancis, Elyona et Papercut rejoignent la liste.", "Beastyqt, Chuckfrancis, Elyona and Papercut join the list."),
          b("24 streamers de plus avec des replays Twitch : Engines Of Creation, MrEggoWaffles, Starflark, Bitcousin, VES Anotand, Sirius123, Muhodo, bakmogoon, tobradex, VES Msn.bodog, yak_aoe, Cateran, Kurovsky, Bexder, Realt1ger, 3D!Scatter, VES Myriad, faye-chan, LaSh, FünfmalViereck, Scapolocaldo667, GiveUAnxiety, warlord the GREAT et Bucephale.", "24 more streamers with Twitch replays: Engines Of Creation, MrEggoWaffles, Starflark, Bitcousin, VES Anotand, Sirius123, Muhodo, bakmogoon, tobradex, VES Msn.bodog, yak_aoe, Cateran, Kurovsky, Bexder, Realt1ger, 3D!Scatter, VES Myriad, faye-chan, LaSh, FünfmalViereck, Scapolocaldo667, GiveUAnxiety, warlord the GREAT and Bucephale."),
          b("Les pros actifs du classement e-sport d'aoe4world qui ont une chaîne Twitch sont ajoutés automatiquement.", "Active pros from aoe4world's e-sport ranking who have a Twitch channel are added automatically."),
        ],
      },
      {
        title: b("WoW : méta PvE, top par spé et méta PvP refaits", "WoW: PvE meta, top by spec and PvP meta redone"),
        items: [
          b("Méta PvE : les meilleures clés de la saison s'affichent tout de suite, filtrables par donjon (illustration et acronyme). Les affixes de la semaine passent en petit avec leur icône.", "PvE meta: the season's best keys show right away, filterable by dungeon (picture and acronym). This week's affixes are smaller, with their icon."),
          b("Top par spé : une grille de classes avec leurs spécialisations, puis les 10 meilleurs joueurs de la spé, puis le build des meilleurs en dessous. Fini les builds vides sur les spés rares (Évocateur Préservation).", "Top by spec: a class grid with its specializations, then the spec's 10 best players, then the best players' build below. No more empty builds on rare specs (Preservation Evoker)."),
          b("Talents lisibles : arbres de classe, de spé et de héros séparés ; survole ou touche un talent pour voir sa description et la part des meilleurs qui le prennent.", "Readable talents: class, spec and hero trees apart; hover or tap a talent to see its description and the share of the best players taking it."),
          b("Équipement en cartes avec l'image de chaque objet, l'enchantement nommé et tout traduit en français.", "Gear as cards with each item's picture, the enchant by name, all translated."),
          b("Méta PvP : la spé de chaque joueur en icône, filtre par classe puis spé, et le build de la spé choisie juste dessous, toujours affiché (la spé la mieux placée par défaut).", "PvP meta: each player's spec as an icon, class then spec filter, and the chosen spec's build right below, always shown (the best-placed spec by default)."),
          b("Recherche de personnage WoW : tes favoris s'affichent dans la liste de suggestions.", "WoW character search: your favorites show in the suggestion list."),
        ],
      },
      {
        title: b("Site : plus léger et indépendant", "Site: lighter and independent"),
        items: [
          b("Les robots d'IA qui parcouraient des milliers de pages de joueurs chaque jour sont refusés : le site reste gratuit à faire tourner et rapide pour toi.", "AI crawlers that walked thousands of player pages a day are now turned away: the site stays free to run and fast for you."),
          b("Les pages de joueurs et de parties restent ouvertes à tous les visiteurs, elles ne sont simplement plus aspirées par les moteurs.", "Player and game pages stay open to every visitor; search engines just no longer crawl them."),
        ],
      },
      {
        title: b("WoW : builds JcJ, objets et consommables", "WoW: PvP builds, items and consumables"),
        items: [
          b("Nouvelle page « Builds PvP par spé » : pour Solo Shuffle, 2v2, 3v3, Blitz et champs de bataille cotés, l'arbre de talents, les talents JcJ, l'équipement, les enchantements et les gemmes des 30 meilleurs joueurs de ta spé, en pourcentages. Mis à jour une fois par jour.", "New \"PvP builds by spec\" page: for Solo Shuffle, 2v2, 3v3, Blitz and rated battlegrounds, the talent tree, PvP talents, gear, enchants and gems of the spec's 30 best players, in percentages. Updated once a day."),
          b("Chaque objet porte ses étiquettes Set, Craft et Embelli, et sa fiche indique l'ensemble complet, le boss et le donjon ou raid où il tombe, et si c'est un objet fabriqué.", "Every item carries its Set, Crafted and Embellished tags, and its page shows the full set, the boss and dungeon or raid it drops in, and whether it is crafted."),
          b("Builds des meilleurs (Warcraft Logs) : flacon, nourriture, rune et huile les plus utilisés par spé.", "Best players' builds (Warcraft Logs): the most used flask, food, rune and oil per spec."),
        ],
      },
      {
        title: b("Vidéos : tes chaînes YouTube retrouvées", "Videos: your YouTube channels found"),
        items: [
          b("Une quarantaine de chaînes de ta liste (StarCraft II, HotS, LoL, TFT, WoW, Pokémon) sont reliées à leur vraie chaîne YouTube.", "About forty channels from your list (StarCraft II, HotS, LoL, TFT, WoW, Pokémon) are now linked to their real YouTube channel."),
          b("Les chaînes données par leur nom d'utilisateur sont lues correctement : plusieurs étaient écartées à tort comme « mauvaise chaîne ».", "Channels given by user name are now read correctly: several were wrongly left out as \"wrong channel\"."),
          b("Quand YouTube répond « occupé », 1DIFF réessaie avec une courte pause avant de renoncer.", "When YouTube answers \"busy\", 1DIFF retries after a short pause before giving up."),
        ],
      },
      {
        title: b("WoW : le build des meilleurs, spé par spé", "WoW: the best players' build, spec by spec"),
        items: [
          b("Nouvelle page « Top par spé » (Méta PvE) : pour chaque spécialisation, les talents à copier en un clic, l'équipement le plus porté par emplacement, les enchantements et les gemmes des meilleurs joueurs de la saison, avec le pourcentage d'usage.", "New \"Top by spec\" page (PvE Meta): for each specialization, talents to copy in one click, the most worn gear per slot, and the enchants and gems of the season's best players, with usage percentages."),
          b("Sur la fiche d'un personnage : « Les meilleurs prennent plutôt ça » compare ton équipement à celui des meilleurs de ta spé.", "On a character sheet: \"The best players go for this instead\" compares your gear to the best players of your spec."),
          b("On montre l'usage, pas un taux de victoire par build.", "We show usage, not a win rate per build."),
          b("L'accueil WoW montre les 13 classes avec leurs spécialisations en icônes, et chaque classe a sa page. Les icônes d'objets et les races les plus jouées s'ajoutent à « Top par spé ».", "The WoW home shows the 13 classes with their specializations as icons, and each class has its own page. Item icons and the most played races join \"Top by spec\"."),
          b("Recherche de personnage WoW : plus de choix de serveur en Retail (les suggestions couvrent tous les serveurs), barre plus haute comme sur les autres jeux. En Forever, les personnages déjà consultés sur ton appareil sont proposés en suggestion.", "WoW character search: no more realm picker in Retail (suggestions cover every realm), taller bar like the other games. In Forever, characters you already looked up on your device are suggested."),
          b("Top par spé : choisis ta classe puis ta spécialisation. L'arbre de talents s'affiche avec le pourcentage des meilleurs joueurs qui ont pris chaque talent (orange : presque tous, violet : souvent, gris : rare). L'échantillon passe à 40 joueurs par spé, objets avec illustration et nom français, un clic mène à la page de l'objet, enchantements et gemmes nommés.", "Top by spec: pick your class then your specialization. The talent tree shows the share of the best players who took each talent (orange: nearly all, purple: often, grey: rare). The sample grows to 40 players per spec, items come with their picture and French name, a click opens the item page, enchants and gems are named."),
          b("Le butin et le JcJ de WoW sont ouverts.", "WoW loot and PvP are now open."),
        ],
      },
      {
        title: b("AoE IV : analyse de partie", "AoE IV: game analysis"),
        items: [
          b("Nouveau dans « Progresser » : tes chiffres face aux gagnants de ton rang et du rang au-dessus (villageois à 15:00, revenu à 10:00, réserve, villageois perdus, actions par minute), dans ton mode de jeu.", "New in \"Improve\": your numbers against the winners of your rank and the rank above (villagers by 15:00, income at 10:00, bank, villagers lost, actions per minute), in your game mode."),
          b("Le Top 3 compare désormais aussi à l'équipe d'en face : réserve et centres-villes ne ressortent que si tu fais moins bien qu'elle, et tes choix d'unités ou tes combats seulement si tu as perdu tes échanges. Résultat : 2 fois moins de reproches dans les parties gagnées.", "The Top 3 now also compares you to the other side: bank and Town Centers only come up when you do worse than them, and unit choices or fights only when you lost your trades. Result: half as many remarks on games you won."),
          b("Ordre du Dragon : les villageois dorés comptent enfin comme des villageois (ils étaient pris pour de l'armée).", "Order of the Dragon: gilded villagers finally count as villagers (they were taken for army)."),
          b("En 2v2, 3v3 et 4v4, le Top 3 tient compte de tes coéquipiers : le rôle de chacun (pression, économie, défense), un conseil quand ton allié se fait raider alors que tu as la plus grosse armée, et un mot quand l'équipe adverse te prend pour cible.", "In 2v2, 3v3 and 4v4, the Top 3 takes your teammates into account: everyone's role (pressure, economy, defense), a tip when your ally gets raided while you hold the biggest army, and a note when the other team targets you."),
          b("Des conseils réécrits : plus courts, le chiffre d'abord, une action concrète, et plusieurs tournures pour ne pas relire la même phrase à chaque partie.", "Rewritten tips: shorter, the number first, one concrete action, and several wordings so you don't read the same sentence every game."),
          b("Une seule règle par point : la page de partie ne peut plus se contredire. Les anciens encarts « Ce qui a marché / À travailler » et le reproche « Château tardif » disparaissent ; les fiches de chaque joueur et « Leurs erreurs à exploiter » reprennent le même Top 3.", "One rule per point: the game page can no longer contradict itself. The old \"What worked / To work on\" boxes and the \"late Castle Age\" remark are gone; each player's card and \"Their mistakes to exploit\" use the same Top 3."),
          b("Nouveaux points forts : bonne réaction aux raids, supériorité bien exploitée, défenses qui ont payé. La réserve n'est plus qu'un point à travailler.", "New strengths: a good answer to raids, an edge well used, defenses that paid off. The bank is now only a point to work on."),
          b("Deux réflexes lus dans la partie : lanciers ou tour face à la cavalerie lourde en Féodal (reproché seulement si des villageois tombent), et en 1v1 la bonne réponse à un tower rush : de l'or ailleurs, archers et engins de siège, pas de tour contre une tour.", "Two reflexes read from the game: spearmen or a tower against heavy cavalry in Feudal Age (only flagged when villagers die), and in 1v1 the right answer to a tower rush: gold elsewhere, archers and siege, no tower against a tower."),
          b("Ordre du Dragon : le centre-ville est de nouveau jugé, avec le même objectif de 100 villageois que les autres civilisations (seuls les Jin restent à 95).", "Order of the Dragon: the Town Center is judged again, with the same 100-villager goal as the other civilizations (only the Jin stay at 95)."),
        ],
      },
      {
        title: b("League of Legends", "League of Legends"),
        items: [
          b("Les matchs LoL que tu peux pronostiquer depuis le menu e-sport apparaissent aussi dans la page Pronostics, même quand les dates officielles du tournoi sont imprécises.", "LoL matches you can vote on from the e-sport menu now also show in the Predictions page, even when the tournament's official dates are fuzzy."),
        ],
      },
      {
        title: b("WoW : icônes de spé toujours visibles", "WoW: spec icons always visible"),
        items: [
          b("Les icônes de spécialisation s'affichent partout (compos, tier list, classements) : plus de cases vides sur téléphone, et si une icône manque, ses initiales s'affichent avec le nom au toucher.", "Specialization icons now show everywhere (compositions, tier list, rankings): no more empty squares on a phone, and if an icon is missing its initials show up with the name on touch."),
        ],
      },
    ],
  },
  {
    date: "2026-12-08",
    title: b("Toutes tes chaînes YouTube, classées par type", "All your YouTube channels, sorted by type"),
    summary: b(
      "Les vidéos de ta liste de créateurs arrivent pour AoE IV, StarCraft II, Heroes of the Storm, LoL et WoW, avec un tri par type de vidéo.",
      "Videos from your list of creators arrive for AoE IV, StarCraft II, Heroes of the Storm, LoL and WoW, with a filter by type of video.",
    ),
    groups: [
      {
        title: b("Tout le site", "Whole site"),
        items: [
          b("Protection de base ajoutée sur chaque page (pas d'affichage dans un cadre externe, liens plus respectueux de ta vie privée).", "Basic protection added to every page (no display inside external frames, links that respect your privacy)."),
          b("Un lien « Aller au contenu » apparaît quand tu navigues au clavier (touche Tab).", "A \"Skip to content\" link appears when you browse with the keyboard (Tab key)."),
          b("La recherche, les suggestions, les pronostics et les défis Pokémon limitent maintenant le nombre de demandes par minute, pour éviter les abus sans gêner un usage normal.", "Search, suggestions, predictions and Pokémon challenges now cap the number of requests per minute, to prevent abuse without getting in the way of normal use."),
          b("Les pages Classement des pros AoE IV, Regarder et l'encyclopédie StarCraft II ne débordent plus sur téléphone, et les petites initiales des icônes StarCraft II restent lisibles.", "The AoE IV pro ranking, Watch and StarCraft II encyclopedia pages no longer overflow on phones, and the small initials on StarCraft II icons stay readable."),
          b("WoW Forever : les pages Méta et Guides ont chacune leur titre d'onglet.", "WoW Forever: the Meta and Guides pages each have their own tab title."),
          b("Ta connexion par compte lié expire maintenant au bout d'un an, de façon signée (plus sûr si un cookie fuite).", "Your linked-account sign-in now expires after a year, with a signed expiry (safer if a cookie ever leaks)."),
        ],
      },
      {
        title: b("Pronostics et 1Coins", "Predictions and 1Coins"),
        items: [
          b("Le solde est visible sur toutes les pages, sur ordinateur comme sur téléphone, en jour comme en nuit. Un appui ouvre les pronostics.", "The balance shows on every page, on desktop and phone, in day and night mode. Tap it to open predictions."),
          b("Il se met à jour tout seul quand tu mises, retires un pari ou récupères ta prime de la semaine.", "It updates by itself when you bet, withdraw a bet or claim your weekly bonus."),
        ],
      },
      {
        title: b("AoE IV : ton Top 3 pour progresser", "AoE IV: your Top 3 to improve"),
        items: [
          b("Une partie de moins de 6 minutes n'est plus notée : on affiche « Partie trop courte pour être notée » au lieu d'une note trompeuse.", "A game under 6 minutes is no longer scored: we show \"Game too short to be scored\" instead of a misleading mark."),
          b("Le Top 3 s'enrichit : il repère aussi les unités qui perdent l'échange contre l'armée en face (avec quoi les remplacer) et, en 1v1, ton nombre de villageois à 10:00 comparé aux joueurs Conquérant.", "The Top 3 grows: it also spots units that lose the trade against the army in front (and what to swap them for) and, in 1v1, your villager count at 10:00 against Conqueror players."),
          b("Jusqu'à 3 points forts s'affichent désormais sous les priorités : combats rentables, bons choix d'unités, villageois bien protégés, objectif de villageois atteint, réserve bien dépensée, Féodal en avance ou villageois au niveau des meilleurs.", "Up to 3 strengths now show under the priorities: profitable fights, good unit choices, well-protected villagers, villager goal reached, well-spent bank, early Feudal or villagers on par with the best."),
          b("En tête de chaque analyse de partie, jusqu'à 3 priorités classées par impact estimé (réserve non dépensée, centres-villes à l'arrêt, villageois perdus, combats, Féodal comparé à ton rang), chacune avec comment s'améliorer. Aucune si la partie est bien jouée.", "At the top of every game analysis, up to 3 priorities ranked by estimated impact (unspent resources, idle Town Centers, villagers lost, fights, Feudal against your rank), each with how to improve. None when the game was well played."),
        ],
      },
      {
        title: b("WoW : tier list Mythique+ par donjon et compos qui gagnent", "WoW: Mythic+ tier list per dungeon and winning compositions"),
        items: [
          b("La cote Mythique+ des joueurs s'affiche toujours, même quand la saison en cours n'a pas encore de score : on montre alors la dernière saison notée.", "A player's Mythic+ rating always shows, even when the current season has no score yet: the latest scored season is shown instead."),
          b("La tier list Mythique+ se filtre par donjon : choisis le tien et vois les spés les plus jouées dans ses meilleures clés.", "The Mythic+ tier list can be filtered by dungeon: pick yours and see the most played specs in its best keys."),
          b("Nouveau : les compos de groupe les plus jouées (tank, soigneur et trois DPS), avec les icônes de spé.", "New: the most played group compositions (tank, healer and three DPS), shown with spec icons."),
          b("La page Mythique+ est plus légère : les explications se déplient à la demande.", "The Mythic+ page is lighter: explanations unfold on demand."),
        ],
      },
      {
        title: b("Pages plus rapides dès la première visite", "Faster pages from the very first visit"),
        items: [
          b("Ces pages se rechargent en arrière-plan toutes les dix minutes : plus d'attente de plusieurs secondes après une mise à jour du site.", "These pages refresh in the background every ten minutes: no more waiting several seconds after a site update."),
          b("La tier list LoL pro recharge moins de données à la fois, donc elle se met à jour plus vite.", "The pro LoL tier list reloads less data at a time, so it updates faster."),
        ],
      },
      {
        title: b("Confort sur téléphone", "Comfort on your phone"),
        items: [
          b("Plus aucun texte en dessous de 12 px.", "No text smaller than 12 px anymore."),
          b("Filtres, puces de héros et liens des classements plus grands à toucher.", "Filters, hero chips and ranking links are bigger to tap."),
        ],
      },
      {
        title: b("Mobile : plus rien ne dépasse de l'écran", "Mobile: nothing sticks out of the screen anymore"),
        items: [
          b("Sur téléphone, les cartes d'équipes de Pokémon Champions (constructeur et combat) tiennent dans l'écran, tout comme les cartes de rang de ton profil AoE IV et plusieurs listes d'autres jeux.", "On a phone, the Pokémon Champions team cards (builder and battle) now fit the screen, as do the rank cards on your AoE IV profile and several lists in other games."),
          b("Chaque page de chaque jeu a été vérifiée en 360, 390 et 412 pixels, en français et en anglais.", "Every page of every game was checked at 360, 390 and 412 pixels, in French and English."),
        ],
      },
      {
        title: b("Pokémon Champions : le combat d'équipe en vitrine", "Pokémon Champions: team battle up front"),
        items: [
          b("Le combat d'équipe contre équipe a son grand bloc en tête de l'accueil, avec un aperçu des deux équipes face à face.", "The team-versus-team battle now has a big block at the top of the home page, with a preview of the two teams facing each other."),
        ],
      },
      {
        title: b("Pages en préparation : LoL, TFT et WoW", "Pages on the way: LoL, TFT and WoW"),
        items: [
          b("Ce qui attend encore des données apparaît grisé dans les menus : recherche et profils LoL, méta et joueurs TFT, builds, butin et PvP de WoW, méta et guides de WoW Forever.", "What still waits for data is greyed out in the menus: LoL search and profiles, TFT meta and players, WoW builds, loot and PvP, WoW Forever meta and guides."),
          b("Tout le reste reste ouvert : encyclopédies, e-sport, talents, fiche de personnage.", "Everything else stays open: encyclopedias, esports, talents, character sheet."),
        ],
      },
      {
        title: b("Age of Empires IV : patch notes", "Age of Empires IV: patch notes"),
        items: [
          b("Sur téléphone, la page des patchs ne déborde plus : chaque civilisation tient dans l'écran.", "On a phone, the patch notes page no longer overflows: every civilization fits the screen."),
        ],
      },
      {
        title: b("Age of Empires IV : profils des joueurs", "Age of Empires IV: player profiles"),
        items: [
          b("Quatre onglets en haut de page : Profil, Parties (tout l'historique avec ses filtres), Statistiques et Progression (badges, objectifs et évolution du joueur).", "Four tabs at the top: Profile, Games (the whole history with its filters), Statistics and Progress (the player's badges, goals and growth)."),
          b("Le profil garde un aperçu des dernières parties et un lien vers toutes les parties.", "The profile keeps a preview of the latest games and a link to all games."),
          b("Au survol (ou au toucher sur téléphone) d'un classement, tu vois le rang le plus haut atteint, comme sur aoe4world.", "Hover (or tap on a phone) a rating to see the highest rank reached, as on aoe4world."),
        ],
      },
      {
        title: b("Toutes les vidéos", "Every video page"),
        items: [
          b("Nouveau filtre « Type de vidéo » : compétition, replay, analyse, guide, méta, actualité. Les shorts et les réactions sont écartés.", "New \"Video type\" filter: competition, replay, analysis, guide, meta, news. Shorts and reaction videos are left out."),
          b("Une page « Chaînes YouTube suivies » montre, jeu par jeu, quelles chaînes sont retrouvées et actives.", "A \"Followed YouTube channels\" page shows, game by game, which channels were found and are active."),
          b("La page des chaînes distingue maintenant « pas retrouvée » de « YouTube ne répond pas », et demande les chaînes une par une pour ne plus saturer YouTube.", "The channels page now tells \"not found\" apart from \"YouTube is not answering\", and asks for channels a few at a time so YouTube is no longer flooded."),
        ],
      },
      {
        title: b("Heroes of the Storm ouvre", "Heroes of the Storm is open"),
        items: [
          b("Les 90 héros, classés par rôle de draft (tank, bruiser, soigneur, support, assassin à distance ou au corps à corps), avec une recherche qui pardonne les fautes.", "All 90 heroes, grouped by draft role (tank, bruiser, healer, support, ranged or melee assassin), with a typo-friendly search."),
          b("Chaque héros a sa page : tous les talents par niveau et toutes les capacités, lisibles aussi sur téléphone.", "Each hero has a page: every talent by level and every ability, easy to read on a phone too."),
          b("Les 14 cartes et leur objectif en quelques mots, et les tournois à venir, en cours et terminés. La tier list arrive dès qu'on a des statistiques fiables.", "The 14 maps and their objective in a few words, plus upcoming, ongoing and finished tournaments. The tier list arrives as soon as we have reliable stats."),
        ],
      },
      {
        title: b("Par jeu", "By game"),
        items: [
          b("AoE IV, StarCraft II, LoL : les créateurs de ta liste (en français et en anglais) s'ajoutent aux chaînes déjà suivies.", "AoE IV, StarCraft II, LoL: the creators on your list (French and English) join the channels already followed."),
          b("TFT : Frodan, Mortdog, Dishsoap, Soju, TFT Academy et les créateurs français de ta liste rejoignent la page Vidéos.", "TFT: Frodan, Mortdog, Dishsoap, Soju, TFT Academy and the French creators on your list join the Videos page."),
          b("Pokémon Champions : toutes tes chaînes VGC et Champions, avec un filtre de format Duo / Solo / VGC (le Duo en premier, le VGC jamais confondu avec Champions).", "Pokémon Champions: all your VGC and Champions channels, with a Duo / Solo / VGC format filter (Duo first, VGC never mixed up with Champions)."),
          b("Heroes of the Storm : un bloc « Tier list et talents » sur l'accueil renvoie vers Heroes Profile, la référence des statistiques de héros.", "Heroes of the Storm: a \"Tier list and talents\" block on the home page links to Heroes Profile, the reference for hero stats."),
          b("Heroes of the Storm : une page Vidéos avec Khaldor, HeroesHearth, FanHOTS et les autres.", "Heroes of the Storm: a Videos page with Khaldor, HeroesHearth, FanHOTS and the others."),
          b("WoW : Retail et WoW Forever restent séparés, avec un filtre PvP, PvE, Mythique+ et Raids.", "WoW: Retail and WoW Forever stay separate, with a PvP, PvE, Mythic+ and Raids filter."),
        ],
      },
    ],
  },
  {
    date: "2026-12-07",
    title: b("Pronostics, comptes, et six jeux qui s'étoffent", "Predictions, accounts, and six games growing"),
    summary: b(
      "Tu peux maintenant parier des 1Coins sur les matchs e-sport, te connecter avec un mot de passe ou Battle.net, et StarCraft II, TFT, LoL et Pokémon Champions gagnent de grosses pages.",
      "You can now bet 1Coins on esports matches, sign in with a password or Battle.net, and StarCraft II, TFT, LoL and Pokémon Champions get big new pages.",
    ),
    groups: [
      {
        title: b("Pronostics : miser librement", "Predictions: bet any amount"),
        items: [
          b("Mise libre : tape le montant de 1Coins que tu veux, en plus des montants rapides.", "Free stake: type any amount of 1Coins you like, on top of the quick amounts."),
          b("Tu votes et tu mises directement dans la liste « À pronostiquer », sans ouvrir le match.", "Vote and bet right in the \"To predict\" list, without opening the match."),
          b("LoL : le pari ne renvoie plus d'erreur (l'adresse PandaScore du tournoi était mauvaise).", "LoL: betting no longer errors out (the PandaScore tournament address was wrong)."),
          b("Quand les calendriers ne répondent pas, la page l'explique au lieu de rester vide.", "When the calendars don't answer, the page says so instead of staying empty."),
        ],
      },
      {
        title: b("Age of Empires IV : tier list des pros et pronostics", "Age of Empires IV: pro tier list and predictions"),
        items: [
          b("Tier list des pros : les listes terrestres, hybrides et eau lisent maintenant les 4 derniers grands tournois (au lieu d'un seul) et montrent les cartes jouées avec leur nombre de parties, pour ne plus tomber sur une catégorie vide.", "Pro tier list: the land, hybrid and water lists now read the latest 4 big tournaments (instead of one) and show the maps played with their game counts, so no category stays empty."),
          b("Pronostics : quand les matchs d'un tournoi sont encore « à déterminer » (comme la Noodle Air Cup), un message explique que le vote s'ouvre match par match dès que l'horaire et les deux joueurs sont publiés.", "Predictions: when a tournament's matches are still \"to be determined\" (like the Noodle Air Cup), a message explains that voting opens match by match once the time and both players are published."),
        ],
      },
      {
        title: b("Version anglaise", "English version"),
        items: [
          b("Encyclopédie, builds, progression, outils, tournois, analyse de partie et fiches joueurs AoE IV, plus patchs et joueurs LoL : tout est maintenant disponible en anglais.", "Encyclopedia, builds, progression, tools, tournaments, game analysis and player pages for AoE IV, plus LoL patches and players: everything is now available in English."),
          b("Les descriptions des unités, bâtiments et civilisations, les textes de l'analyse de partie, du coach et des badges, les données de patch LoL et les noms d'unités des outils existent aussi en anglais.", "Unit, building and civilization descriptions, game analysis, coach and badge texts, LoL patch data and tool unit names are now in English too."),
        ],
      },
      {
        title: b("Pronostics, profil et StarCraft II", "Predictions, profile and StarCraft II"),
        items: [
          b("Pronostics : les jeux se choisissent par leur logo. Rocket League est retiré, Counter-Strike 2 est mis de côté tant que son calendrier n'est pas là.", "Predictions: games are picked by their logo. Rocket League is gone, and Counter-Strike 2 is set aside until its calendar is ready."),
          b("Menu du profil : tes comptes Age of Empires IV Steam affichent leur rang (solo, sinon équipe) au lieu d'un tiret. Plus de « Mes niveaux ».", "Profile menu: your Steam Age of Empires IV accounts show their rank (solo, else team) instead of a dash. No more \"My levels\"."),
          b("La progression Age of Empires IV ne montre plus StarCraft II ni Battle.net.", "Age of Empires IV progression no longer lists StarCraft II or Battle.net."),
          b("StarCraft II : les dernières vidéos et les plus vues sont mises en avant sur l'accueil.", "StarCraft II: the latest and most viewed videos are featured on the home page."),
        ],
      },
      {
        title: b("Pokémon Champions : défie tes amis", "Pokémon Champions: challenge your friends"),
        items: [
          b("Combat entre joueurs : crée un lien de défi avec ton équipe, ton ami de 1DIFF l'ouvre, choisit la sienne, et vous jouez chacun sur votre écran.", "Player battles: create a challenge link with your team, your 1DIFF friend opens it, picks theirs, and you each play on your own screen."),
          b("Bouton Abandonner pendant un combat, et combat arrêté proprement quand tu quittes la page.", "A Forfeit button during a battle, and the battle stops cleanly when you leave the page."),
          b("Les 2 Pokémon sur le terrain et ceux en réserve sont bien séparés à l'écran.", "The 2 Pokémon on the field and the ones in reserve are clearly apart on screen."),
          b("Nouvelles équipes Distorsion et Piège Requiem, et les vraies capacités de soutien (Abri, Bluff, Distorsion) dans les équipes du moment.", "New Trick Room and Perish Trap teams, and the real support moves (Protect, Fake Out, Trick Room) in the current teams."),
          b("Tu peux supprimer tes équipes depuis le choix d'équipe, et l'accueil Pokémon Champions montre les vidéos à la une.", "You can delete your teams from the team picker, and the Pokémon Champions home shows featured videos."),
          b("Équipes de référence : choisis un ou plusieurs Pokémon pour construire autour d'eux, et seules les équipes qui les jouent restent (les Méga comptent). Chaque équipe a bien ses 6 Pokémon.", "Reference teams: pick one or more Pokémon to build around them, and only the teams that play them stay (Megas count). Every team now shows all 6 Pokémon."),
          b("Constructeur : des suggestions de Pokémon qui vont bien avec ton équipe, d'après le classé et les tournois, à ajouter en un clic.", "Team builder: suggestions of Pokémon that go well with your team, from ranked and tournaments, added in one click."),
          b("Combat d'équipe : « Voir le détail » montre chaque Pokémon de ton équipe (attaques, talent, objet, nature, stats), au choix de l'équipe comme pendant le combat, et un filtre retrouve les équipes avec un Pokémon donné.", "Team battle: \"See the details\" shows each Pokémon of your team (moves, ability, item, nature, stats), both when picking the team and during the battle, and a filter finds the teams with a given Pokémon."),
          b("Pokémon sur téléphone : le combat reste à l'écran à chaque action, le journal se replie sous le terrain, et le simulateur a un bouton pour aller droit aux dégâts.", "Pokémon on phones: the battle stays on screen at every action, the log folds under the field, and the simulator has a button that jumps straight to the damage."),
          b("Vidéos Pokémon : les chaînes qui ne répondaient plus sont corrigées.", "Pokémon videos: the channels that no longer answered are fixed."),
          b("AoE IV, simulateur de combat : il démarre quand tu cliques sur Lancer, reste immobile en pause et s'arrête quand tu changes de page.", "AoE IV fight simulator: it starts when you press Start, stands still when paused and stops when you change page."),
        ],
      },
      {
        title: b("World of Warcraft", "World of Warcraft"),
        items: [
          b("Recherche de personnage par simple pseudo : tous les personnages de ce nom, sur tous les royaumes, et leur fiche avec le score Mythic+.", "Character search by name alone: every character with that name, on every realm, and their sheet with the Mythic+ score."),
          b("Fiche Retail : score, barre vers ton objectif (3 600 par défaut), donjons à pousser, dernières clés et raids. Fiche Forever : niveau, classe et équipement.", "Retail sheet: score, bar towards your goal (3,600 by default), dungeons to push, latest keys and raids. Forever sheet: level, class and gear."),
          b("Mythic+ dans le site : affixes de la semaine, paliers de score (Explorateur à Mythe), donjons de la saison et meilleures clés par région et par donjon, avec un lien vers chaque joueur.", "Mythic+ in the site: this week's affixes, score levels (Explorer to Myth), season dungeons and the best keys by region and dungeon, each player linking to their sheet."),
          b("Guides PvE : le butin de chaque donjon et raid, boss par boss, avec l'icône, le niveau et l'emplacement de chaque objet et une fiche par objet. Le PvP arrive ensuite.", "PvE guides: the loot of every dungeon and raid, boss by boss, with each item's icon, level and slot and a page per item. PvP comes next."),
          b("Builds WoW : les talents et l'équipement les plus joués par les meilleurs joueurs de chaque spécialisation, d'après Warcraft Logs.", "WoW builds: the talents and gear most played by the best players of each specialisation, from Warcraft Logs."),
          b("Fiche personnage WoW façon armurerie : rendu, équipement de chaque côté, stats, arbre de talents, tous les donjons de la saison. Même mise en page pour WoW Forever.", "WoW character sheet in the armory style: render, equipment on both sides, stats, talent tree, every season dungeon. Same layout for WoW Forever."),
          b("Tier list WoW Mythique+ par rôle (tanks, soigneurs, DPS), d'après les meilleures clés de la saison.", "WoW Mythic+ tier list by role (tanks, healers, DPS), from the season's best keys."),
          b("Fiche WoW complète : niveau, guilde, sets et bonus de set, métiers, hauts faits, JcJ et honneur, cotes Mythique+ de toutes les saisons, Warcraft Logs. La fiche s'affiche même si Raider.io ne connaît pas le personnage.", "Complete WoW sheet: level, guild, sets and set bonuses, professions, achievements, PvP and honor, Mythic+ scores of every season, Warcraft Logs. The sheet shows even when Raider.io does not know the character."),
          b("Recherche de guilde WoW avec la liste de ses membres, et favoris pour les personnages et les guildes.", "WoW guild search with its member list, and favorites for characters and guilds."),
          b("WoW Forever devient un jeu à part entière, avec son menu, son accueil et sa couleur. WoW a désormais une méta PvE (clés, tier lists) et une méta PvP (classement des arènes), des routes Mythique+ et les icônes de classe et de spécialisation.", "WoW Forever becomes a game of its own, with its menu, home and colour. WoW now has a PvE meta (keys, tier lists) and a PvP meta (arena ladder), Mythic+ routes and class and specialization icons."),
          b("WoW : « Mes personnages » récupérés automatiquement depuis ton compte Battle.net (reconnecte-toi une fois pour autoriser la lecture), matchs des tournois e-sport et vidéos sur l'accueil.", "WoW: \"My characters\" read automatically from your Battle.net account (sign in once more to allow it), esports tournament matches and videos on the home page."),
          b("E-sport WoW : les tournois du circuit (Arena World Championship, Mythic Dungeon International) avec une page par tournoi.", "WoW esports: the circuit's tournaments (Arena World Championship, Mythic Dungeon International) with a page per tournament."),
          b("WoW : page Talents pour comparer deux joueurs de la même spécialisation (ce qu'ils ont en commun, ce que l'un a et pas l'autre) et simuler ton propre arbre, avec un lien à partager.", "WoW: a Talents page to compare two players of the same specialization (what they share, what only one has) and simulate your own tree, with a link to share."),
          b("WoW : les pages de donjon montrent maintenant, pour chaque boss, ses capacités et mécaniques, son butin et un emplacement pour les routes Keystone.guru (intégration officielle, source citée).", "WoW: dungeon pages now show each boss's abilities and mechanics, its loot and a spot for Keystone.guru routes (official embed, source credited)."),
          b("WoW : fiche personnage et pages refaites pour le téléphone, et favoris désormais rattachés à ton compte 1DIFF quand tu es connecté.", "WoW: character sheet and pages reworked for phones, and favorites now tied to your 1DIFF account when signed in."),
          b("WoW : l'arbre de talents affiche enfin les icônes des sorts, les liens entre les nœuds et, au toucher, le nom et le texte de chaque talent.", "WoW: the talent tree finally shows spell icons, the links between nodes and, on tap, each talent's name and text."),
          b("WoW : tier list PvP (spés les plus jouées par les meilleurs de chaque format d'arène) et guide PvP avec les meilleurs joueurs de chaque spé. Les pages Guides et E-sport renvoient vers nos propres pages au lieu de sites externes.", "WoW: PvP tier list (specs most played by the best of each arena bracket) and a PvP guide with the best players of each spec. The Guides and Esports pages now point to our own pages instead of external sites."),
          b("WoW : en haut de chaque fiche, ta cote Mythique+ et tes cotes PvP : 2c2, 3c3, Solo Shuffle, Blitz et champs de bataille cotés.", "WoW: at the top of every sheet, your Mythic+ rating and your PvP ratings: 2v2, 3v3, Solo Shuffle, Blitz and rated battlegrounds."),
          b("WoW : les routes Mythique+ les plus populaires de chaque donjon, lues sur Keystone.guru et affichées dans son lecteur officiel, sur la page Routes et sur chaque page de donjon.", "WoW: the most popular Mythic+ routes of each dungeon, read from Keystone.guru and shown in its official viewer, on the Routes page and on each dungeon page."),
          b("WoW : les builds montrent aussi les enchantements, les gemmes et les talents des meilleurs joueurs, et chaque spé du guide PvP a sa page de build avec des conseils pour monter les rangs.", "WoW: builds now also show the enchants, gems and talents of the best players, and each spec of the PvP guide has its build page with tips to climb."),
          b("WoW : la recherche de personnage propose des suggestions pendant la frappe (accents et alphabet cyrillique acceptés), comprend les adresses murlok.io, raider.io et Blizzard collées, et quand rien n'est trouvé, explique pourquoi et propose les pseudos proches.", "WoW: character search suggests names as you type (accents and Cyrillic accepted), understands pasted murlok.io, raider.io and Blizzard addresses, and when nothing is found, explains why and offers similar names."),
          b("WoW PvP : la tier list et le guide ont maintenant Solo Shuffle et Blitz, et l'échantillon passe de 50 à 300 joueurs (500 pour Shuffle et Blitz) ; les tier lists Mythique+ lisent 500 clés au lieu de 100. La taille de l'échantillon et la cote minimale sont écrites sur la page.", "WoW PvP: the tier list and guide now cover Solo Shuffle and Blitz, and the sample grows from 50 to 300 players (500 for Shuffle and Blitz); the Mythic+ tier lists read 500 keys instead of 100. The sample size and minimum rating are shown on the page."),
        ],
      },
      {
        title: b("Pronostics : vote sous chaque match", "Predictions: vote under each match"),
        items: [
          b("Age of Empires IV : le vote se fait directement sous chaque match à venir d'un tournoi, sans ouvrir la fiche du match.", "Age of Empires IV: vote right under each upcoming tournament match, without opening the match page."),
          b("Les tournois à venir sont suivis, pas seulement ceux en cours : leurs matchs s'ouvrent au vote dès que l'horaire et les deux camps sont connus.", "Upcoming tournaments are followed too, not only the running ones: their matches open for votes as soon as the time and both sides are known."),
          b("La page Pronostics liste les tournois suivis avec un lien direct vers chacun.", "The Predictions page lists the followed tournaments with a direct link to each."),
          b("Le bouton « Connecte-toi pour voter » affiche enfin son vrai texte.", "The \"Sign in to vote\" button finally shows its real text."),
        ],
      },
      {
        title: b("Tous les jeux", "All games"),
        items: [
          b("Les pages des menus se chargent dès que tu t'en approches : le clic est immédiat.", "Menu pages load as soon as you get near them, so the click is instant."),
          b("Le menu de ton profil liste chaque compte avec l'icône du jeu et son rang, et mène à « Mes niveaux ».", "Your profile menu lists each account with the game's icon and its rank, and links to \"My levels\"."),
          b("StarCraft II et TFT s'affichent sans défilement de côté sur téléphone.", "StarCraft II and TFT no longer scroll sideways on a phone."),
          b("Le bouton « Se connecter pour pronostiquer » s'affiche correctement sur la page des pronostics.", "The \"Sign in to predict\" button now shows properly on the predictions page."),
        ],
      },
      {
        title: b("Compte et pronostics", "Account and predictions"),
        items: [
          b("Pronostics e-sport : vote pour le vainqueur d'un match, gagne des points, grimpe au classement et décroche les badges de Bronze à Conquérant.", "Esports predictions: vote for a match's winner, earn points, climb the leaderboard and unlock badges from Bronze to Conqueror."),
          b("1Coins : une monnaie fictive (jamais d'argent réel) pour miser sur tes pronostics. Les bons parieurs se partagent la cagnotte du match, et un classement par 1Coins est disponible.", "1Coins: a play-money currency (never real money) to stake on your predictions. Correct bettors share the match's pot, and there is a 1Coins leaderboard."),
          b("Prime hebdomadaire de 200 1Coins et récompenses à chaque palier de badge. Un lien « Pronostiquer » apparaît sur chaque match et une entrée dans le menu Compétition.", "A weekly bonus of 200 1Coins and rewards at every badge tier. A “Predict” link appears on every match and in the Competition menu."),
          b("Connexion par e-mail ou pseudo + mot de passe, pseudo unique modifiable, mot de passe oublié par e-mail.", "Sign in with email or username + password, a unique editable username, and password reset by email."),
          b("Connexion Battle.net (BattleTag vérifié), pour StarCraft II et WoW.", "Battle.net sign-in (verified BattleTag), for StarCraft II and WoW."),
          b("Pronostics sur tous les jeux, avec une page multijeux. Les matchs de CS2, Valorant et Rocket League arrivent via PandaScore.", "Predictions on every game, with a multi-game page. CS2, Valorant and Rocket League matches come in through PandaScore."),
          b("1Coins rééquilibrés : gains de badges revus et solde détaillé pour comprendre d'où viennent tes pièces.", "1Coins rebalanced: badge rewards revisited and a detailed balance so you see where your coins come from."),
          b("Mes comptes : Battle.net et Riot ID listés, plusieurs comptes par plateforme, un résumé en tête de Mon profil.", "My accounts: Battle.net and Riot ID listed, several accounts per platform, and a summary at the top of My profile."),
          b("Ligues, habitudes de jeu et une page Progression avec des courbes pour voir tes progrès dans AoE IV.", "Leagues, play habits and a Progression page with curves so you can see your AoE IV progress."),
        ],
      },
      {
        title: b("Tout le site", "Whole site"),
        items: [
          b("Nouvelles icônes de jeux en illustrations pixel arcade, aussi sur les tuiles de la page d'accueil.", "New game icons as pixel-arcade illustrations, also on the home page tiles."),
          b("Mode jour adouci : fond bleuté, couleurs plus marquées et plus faciles à lire.", "Softer day mode: a bluish background and bolder colors that are easier to read."),
          b("Les mêmes onglets dans tous les jeux : Accueil, Mon profil, Méta, Apprendre, Outils, Compétition.", "The same tabs in every game: Home, My profile, Meta, Learn, Tools, Competition."),
          b("Vidéos de tous les jeux : des créateurs pour LoL, WoW, TFT, Pokémon et AoE IV, au même endroit.", "Videos for every game: creators for LoL, WoW, TFT, Pokémon and AoE IV, in one place."),
          b("Une page Notes de version, avec un lien en bas de chaque page.", "A Release notes page, with a link at the bottom of every page."),
        ],
      },
      {
        title: b("Teamfight Tactics", "Teamfight Tactics"),
        items: [
          b("Les traits, les sorts et les statistiques du set 19 sont là : chaque champion affiche ses traits, son sort et ses stats, lus chaque jour sur le wiki officiel de League of Legends (CC BY-SA).", "Set 19 traits, abilities and stats are in: every champion shows its traits, ability and stats, read daily from the official League of Legends wiki (CC BY-SA)."),
          b("Les traits sont cliquables partout : une fiche par trait avec ses paliers, son bonus et la liste des champions qui le partagent.", "Traits are clickable everywhere: a page per trait with its tiers, its bonus and the champions that share it."),
          b("Tris sur les champions (coût, nom, trait), les traits (nom, origines et classes, taille), les objets (nom, statistique) et les augments (nom, récents, set courant), avec un filtre par trait sur les champions.", "Sorting on champions (cost, name, trait), traits (name, origins and classes, size), items (name, stat) and augments (name, newest, current set), with a trait filter on champions."),
          b("Constructeur d'équipe : choisis jusqu'à 10 champions, les traits actifs et leurs paliers se calculent tout seuls, et ton équipe se partage par lien.", "Team builder: pick up to 10 champions, active traits and their tiers are worked out for you, and your team can be shared by link."),
          b("Simulateur de combat : deux équipes face à face, barres de vie animées et déroulé du combat (estimation sans bonus de traits ni d'objets).", "Combat simulator: two teams head to head, animated health bars and a fight log (an estimate, without trait or item bonuses)."),
          b("Le simulateur de combat passe sur un vrai plateau hexagonal : place tes champions et ceux d'en face, donne-leur des étoiles et jusqu'à 3 objets, et regarde-les avancer, attaquer et lancer leurs sorts. Pause et reprise à tout moment.", "The combat simulator moves to a real hexagonal board: place your champions and the enemy's, give them stars and up to 3 items, and watch them move, attack and cast. Pause and resume at any time."),
          b("Le simulateur joue maintenant les bonus de traits (18 traits dont Arcanist, Bodyguard, Slayer, Juggernaut, Renegade, Pentakill), les sorts lus dans leur description (dégâts, zones, boucliers, soins, étourdissements, bonus temporaires), les critiques, les boucliers qui encaissent, le bilan de chaque champion et les traits qu'il ne sait pas encore jouer, signalés comme tels.", "The simulator now plays trait bonuses (18 traits including Arcanist, Bodyguard, Slayer, Juggernaut, Renegade, Pentakill), spells read from their description (damage, areas, shields, heals, stuns, temporary buffs), critical strikes, shields that absorb, a per-champion summary, and flags the traits it cannot play yet."),
          b("TFT sur téléphone : le simulateur tient dans l'écran (plateau figé en haut pendant le combat, éditeur du champion juste sous le plateau, choix des champions dessous), les filtres par trait défilent sur une ligne et le texte d'aide est à jour.", "TFT on phones: the simulator fits the screen (board pinned at the top during the fight, champion editor right under the board, champion picker below), trait filters scroll on one line and the help text is up to date."),
          b("Simulateur plus simple : un toucher sur un champion le place tout seul dans le camp choisi (mêlée devant, distance derrière), et le choix du champion se filtre aussi par trait, avec les logos.", "Simpler simulator: one tap on a champion places it by itself on the chosen side (melee in front, ranged behind), and the champion picker can also be filtered by trait, with logos."),
          b("Enregistre tes équipes avec le nom de ton choix, retrouve-les dans le constructeur et le simulateur, et pars d'idées de compos calculées à partir des traits du set.", "Save your teams under a name of your choice, find them again in the builder and the simulator, and start from team ideas worked out from the set's traits."),
          b("Les textes des traits et des sorts du set 19 sont traduits en français, et le filtre par trait des champions s'affiche avec les logos.", "Set 19 trait and ability texts are translated into French, and the champions' trait filter shows the logos."),
          b("Une tâche automatique vérifie chaque jour les nouvelles données de Riot et de CommunityDragon et propose leur mise à jour.", "An automatic task checks Riot and CommunityDragon data every day and proposes the update."),
        ],
      },
      {
        title: b("Age of Empires IV", "Age of Empires IV"),
        items: [
          b("Repères des meilleurs joueurs : comment les Conquérants ouvrent chaque civilisation et chaque match-up (737 parties étudiées), avec les deux grandes écoles « boom » et « pression ». L'analyse de ta partie dit désormais « plan différent, mais gagnant chez les meilleurs » quand c'est le cas.", "Top-player benchmarks: how Conqueror players open every civilization and matchup (737 games studied), with the two main schools, “boom” and “pressure”. Your game analysis now says “different plan, but winning among the best” when it applies."),
          b("Analyse de partie : ton build réellement joué face au build de référence, tableau de fin plus court (ratio, meilleures valeurs, drapeaux), villageois montés et dorés comptés à leur vrai coût.", "Game analysis: the build you actually played against the reference build, a shorter end table (ratio, best values, flags), and mounted and gilded villagers counted at their real cost."),
          b("Analyse plus juste : coût des âges vérifié, raids et défense mieux lus, économie du joueur lue, builds prioritaires.", "Fairer analysis: age-up costs checked, raids and defense better read, player economy read, priority builds."),
          b("Historique : dépli sans APM, joueurs cliquables, répartition des ressources par joueur (armée, économie, autre, non dépensé) et efficacité des combats.", "History: expandable games without APM, clickable players, per-player resource split (army, economy, other, unspent) and fight efficiency."),
          b("E-sport : phases finales en premier, derniers matchs joués en tête, joueur de chaque civ dans l'info-bulle, liserés vert et rouge pour gagnant et perdant. Match-ups classés 1v1 / équipe avec drapeaux, page Regarder plus lisible.", "Esports: playoffs first, latest played matches on top, each civ's player in the tooltip, green and red edges for winner and loser. Matchups sorted 1v1 / team with flags, a clearer Watch page."),
          b("Statistiques complètes : toutes tes parties de tous tes comptes sont lues, par saison, pour retrouver les mêmes chiffres qu'aoe4world.", "Complete stats: all the games of all your accounts are read, by season, so you find the same numbers as aoe4world."),
          b("Classement et Elo actuels, en solo et en équipe, de chaque joueur : en haut de l'analyse, dans le tableau final et dans l'historique.", "Current rank and Elo, solo and team, for every player: at the top of the analysis, in the end table and in the history."),
          b("Tier list des pros basée sur le dernier grand tournoi, avec les cartes hybrides (eau et terre) mieux reconnues. Joueurs pros avec drapeaux et ligne entière cliquable.", "Pro tier list based on the latest big tournament, with hybrid maps (water and land) better recognized. Pro players with flags and a fully clickable row."),
          b("Les builds des meilleurs joueurs sont maintenant juste sous « Comparer à un build ».", "The top players' builds now sit right under “Compare to a build”."),
          b("Regarder: logos YouTube et Twitch sur les boutons de replay, vérification que la partie tombe bien dans la vidéo, médailles de rang (avec la division réelle) à la place du texte, joueurs et adversaires cliquables, et tri par date.", "Watch: YouTube and Twitch logos on the replay buttons, a check that the game really falls inside the video, rank medals (with the real division) instead of text, clickable players and opponents, and a sort by date."),
          b("Vidéos AoE IV: tri par date, plus récentes ou plus anciennes.", "AoE IV videos: sort by date, newest or oldest."),
          b("Builds: filtre par auteur pour retrouver ceux de tes créateurs préférés.", "Builds: an author filter to find your favorite creators' builds."),
          b("Cartes: toutes les cartes ont maintenant la même présentation, avec ou sans illustration.", "Maps: every map now has the same look, with or without an illustration."),
          b("Pronostics AoE IV et SC2 sur tous les tournois trouvés, en cours ou sur le point de commencer.", "AoE IV and SC2 predictions on every tournament found, running or about to start."),
          b("Joueurs pros: la ligne entière mène au profil du joueur.", "Pro players: the whole row opens the player's profile."),
        ],
      },
      {
        title: b("StarCraft II", "StarCraft II"),
        items: [
          b("Tournois directement dans 1DIFF, avec pages de tournoi internes.", "Tournaments right inside 1DIFF, with in-site tournament pages."),
          b("Page Regarder : streams Twitch en direct, et vidéos filtrées.", "Watch page: live Twitch streams, and filtered videos."),
          b("Tout le module StarCraft II s'affiche mieux sur téléphone : onglets, listes de tournois, matchs et filtres, avec un écran d'attente immédiat entre les pages.", "The whole StarCraft II module now fits phones better: tabs, tournament lists, matches and filters, with an instant loading screen between pages."),
          b("Plus aucun renvoi vers un autre site pour les tournois : résultats, joueurs, matchs et pronostics en 1Coins sur chaque match restent dans 1DIFF.", "No more sending you to another site for tournaments: results, players, matches and 1Coins predictions on every match stay inside 1DIFF."),
          b("Icônes de race, médailles de ligue, favoris, images d'encyclopédie, méta et match-ups par race.", "Race icons, league medals, favorites, encyclopedia images, meta and matchups by race."),
        ],
      },
      {
        title: b("Teamfight Tactics", "Teamfight Tactics"),
        items: [
          b("Nouveau module : champions par coût, traits, objets, augments, e-sport et vidéos (créateurs francophones et internationaux).", "New module: champions by cost, traits, items, augments, esports and videos (French-speaking and international creators)."),
          b("Fiches de champion, objets avec recettes et filtres par statistique, tournois dans le site, filtre « tier list » dans les vidéos.", "Champion pages, items with recipes and stat filters, tournaments inside the site, and a “tier list” filter in the videos."),
          b("Traits sur les champions (liste, recherche, fiche) et données mises à jour chaque jour automatiquement.", "Traits on champions (list, search, page) and data refreshed automatically every day."),
        ],
      },
      {
        title: b("League of Legends", "League of Legends"),
        items: [
          b("Accueil enrichi, e-sport intégré (logos, vainqueurs, tournois) et vidéos filtrables.", "Richer home page, integrated esports (logos, winners, tournaments) and filterable videos."),
          b("Pronostics sur les matchs et menu Compétition aligné sur les autres jeux.", "Predictions on matches and a Competition menu in line with the other games."),
          b("E-sport LoL plus fiable : matchs, résultats et vainqueurs viennent de PandaScore, avec les logos des équipes et un lien pour regarder chaque match.", "More reliable LoL esports: matches, results and winners now come from PandaScore, with team logos and a link to watch each match."),
          b("Tu peux pronostiquer chaque match à venir directement depuis la page E-sport et depuis la page du tournoi.", "You can predict every upcoming match right from the Esports page and the tournament page."),
          b("L'accueil LoL affiche toujours la tier list et les changements de patch, même quand une source met du temps à répondre.", "The LoL home page always shows the tier list and the patch changes, even when a source is slow to answer."),
        ],
      },
      {
        title: b("World of Warcraft", "World of Warcraft"),
        items: [
          b("Nouveau module Retail : fiche de personnage, objectif Mythique+ de 3 600, e-sport, guides et pistes de butin.", "New Retail module: character page, a 3,600 Mythic+ goal, esports, guides and loot leads."),
          b("WoW Forever est annoncé : ses données ne sont pas encore lisibles, on y revient dès que possible.", "WoW Forever is announced: its data is not readable yet, we will come back to it as soon as we can."),
        ],
      },
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("Nouveau module : Pokédex, attaques, objets, tournois (Limitless), équipes de référence avec codes de location, constructeur d'équipe avec import / export Showdown et résultats de combats.", "New module: Pokédex, moves, items, tournaments (Limitless), reference teams with rental codes, a team builder with Showdown import / export and battle results."),
          b("Simulateur de combat, badges de type colorés, historique de combats et images de secours.", "Battle simulator, colored type badges, battle history and fallback images."),
          b("Images corrigées : les Pokémon et objets sans image (nouvelles Méga, équipes de référence) retrouvent maintenant une image de secours au lieu d'une case cassée.", "Fixed images: Pokémon and items with a missing picture (new Megas, reference teams) now fall back to another picture instead of a broken box."),
          b("Tier list du moment (S à D) construite sur la méta du classé, avec une entrée dans le menu Méta.", "Current tier list (S to D) built from the ranked meta, with an entry in the Meta menu."),
          b("Plus de vidéos : de nouveaux créateurs Pokémon s'ajoutent à la page Vidéos.", "More videos: new Pokémon creators join the Videos page."),
          b("Combat d'équipe contre 1DIFF, menu Méta, filtre sur deux types et pronostics sur les tournois.", "Team battles against 1DIFF, a Meta menu, a two-type filter and predictions on tournaments."),
          b("Combat d'équipe plus vivant : chaque attaque s'affiche à l'écran, les PV baissent en direct, les dégâts s'envolent au-dessus du Pokémon touché, et le détail de chaque attaque apparaît au survol. Les objets adverses restent cachés, comme dans le jeu.", "Livelier team battles: every attack shows on screen, HP drains live, damage floats over the Pokémon hit, and each attack's details appear on hover. Opposing items stay hidden, as in the game."),
          b("Choix des équipes simplifié : chaque équipe a un nom (Pluie · Archaludon, Distorsion · Kingambit…), un filtre par style de jeu et six équipes à la fois.", "Simpler team choice: every team has a name (Rain · Archaludon, Trick Room · Kingambit…), a play-style filter and six teams at a time."),
          b("Mes résultats : chaque combat d'entraînement a son analyse, avec ce qui a été bien joué et ce qu'il faut travailler.", "My results: every practice battle gets its own review, with what went well and what to work on."),
        ],
      },
      {
        title: b("Pokémon Champions", "Pokémon Champions"),
        items: [
          b("Les descriptions des attaques, objets et talents sont maintenant en français (textes officiels des jeux), et les natures et types du constructeur et du simulateur aussi.", "Move, item and ability descriptions are now in French (the games' official texts), and so are the natures and types in the builder and the simulator."),
        ],
      },
      {
        title: b("Tout le site", "Whole site"),
        items: [
          b("Traductions : la recherche du menu répond dans la langue du site (noms d'unités, de civilisations, de Pokémon, d'attaques et d'objets, et titres des groupes), et les liens e-sport, encyclopédie et Moi gardent ta langue.", "Translations: the header search answers in the site's language (unit, civilization, Pokémon, move and item names, and group titles), and the esports, encyclopedia and Me links keep your language."),
          b("L'image de partage des liens (Discord, X…) existe en anglais.", "The link preview picture (Discord, X…) now exists in English."),
        ],
      },
    ],
  },
  {
    date: "2026-12-06",
    title: b("Un site plus rapide, une navigation repensée et StarCraft II", "A faster site, rethought navigation and StarCraft II"),
    summary: b(
      "Nouvelle navigation par intention, analyse de partie en un écran, des centaines de conseils de pros, et un premier module StarCraft II.",
      "New intent-based navigation, one-screen game analysis, hundreds of pro tips, and a first StarCraft II module.",
    ),
    groups: [
      {
        title: b("Tout le site", "Whole site"),
        items: [
          b("Navigation par intention : 6 onglets, grand menu, barre du bas sur mobile et recherche « Aller à ».", "Intent-based navigation: 6 tabs, a mega-menu, a mobile bottom bar and a “Go to” search."),
          b("Accueil plus identitaire, mode jour bleu ciel, pages qui ne sautent plus pendant le chargement, premier affichage plus rapide.", "A more distinctive home page, a sky-blue day mode, pages that no longer jump while loading, and faster first display."),
          b("Meilleur référencement (Google, Bing) et mesure d'audience respectueuse.", "Better search-engine presence (Google, Bing) and privacy-friendly analytics."),
          b("Politique de confidentialité, et site installable comme une appli (téléphone et PC).", "A privacy policy, and the site can be installed like an app (phone and PC)."),
        ],
      },
      {
        title: b("Age of Empires IV", "Age of Empires IV"),
        items: [
          b("Analyse de partie en un écran, stats avancées sur demande, conseils ciblés, point de vue par joueur, couleurs du jeu, plan vs jeu et armées « fait / à faire ».", "One-screen game analysis, advanced stats on demand, targeted advice, per-player viewpoint, in-game colors, plan vs play and “done / to do” armies."),
          b("« Ce que disent les pros » : plus de 1 200 conseils tirés des masterclasses et casts de BeastyQt, Valdy et Aussie Drongo.", "“What the pros say”: over 1,200 tips drawn from masterclasses and casts by BeastyQt, Valdy and Aussie Drongo."),
          b("Mes parties dépliables avec filtres, statistiques par saison et par civilisation, date, heure et durée de chaque partie, note 1DIFF distincte de l'Elo.", "Expandable My games with filters, stats by season and by civilization, date, time and length of each game, 1DIFF rating clearly separate from Elo."),
          b("Compétition et outils : bans et tier list de pros, page Joueurs pro, détail d'un match (carte, civs, draft), cartes illustrées, production de villageois selon la civilisation, tableaux de tournoi triables.", "Competition and tools: pro bans and tier list, Pro players page, match detail (map, civs, draft), illustrated maps, villager production by civilization, sortable tournament tables."),
          b("Patchs traduits en français et résumés par civilisation, huile d'olive et argent dans le calculateur, mode « partie en cours » avec deux files.", "Patch notes translated into French and summarized per civilization, olive oil and silver in the calculator, and a “live game” mode with two queues."),
          b("Mon profil, menus au survol et icônes pixel, fin de partie avec titres cumulables, noms de joueurs cliquables, Regarder avec les civs au drapeau.", "My profile, hover menus and pixel icons, end-of-game titles that stack, clickable player names, and Watch with civ flags."),
        ],
      },
      {
        title: b("StarCraft II", "StarCraft II"),
        items: [
          b("Premier module : accueil, recherche et profil de joueur, classement, e-sport et encyclopédie.", "First module: home, player search and profile, ladder, esports and encyclopedia."),
        ],
      },
      {
        title: b("League of Legends", "League of Legends"),
        items: [
          b("Tier list des pros (Leaguepedia) à côté de celle de la solo queue.", "Pro tier list (Leaguepedia) next to the solo queue one."),
        ],
      },
    ],
  },
];

/** Games a note group can belong to, in the site's order; "site" is everything that is not one game (home, account, design…). */
export const NOTE_GAMES = [
  { key: "aoe4", fr: "AoE IV", en: "AoE IV", match: /age of empires|aoe|\bciv\b/i },
  { key: "pokemon", fr: "Pokémon", en: "Pokémon", match: /pok[ée]mon/i },
  { key: "wow-forever", fr: "WoW Forever", en: "WoW Forever", match: /forever/i },
  { key: "wow", fr: "WoW", en: "WoW", match: /\bwow\b|world of warcraft/i },
  { key: "lol", fr: "LoL", en: "LoL", match: /league of legends|\blol\b/i },
  { key: "tft", fr: "TFT", en: "TFT", match: /teamfight|\btft\b/i },
  { key: "sc2", fr: "StarCraft II", en: "StarCraft II", match: /starcraft|\bsc2\b/i },
  { key: "hots", fr: "HotS", en: "HotS", match: /heroes of the storm|\bhots\b/i },
  { key: "dow4", fr: "Dawn of War IV", en: "Dawn of War IV", match: /dawn of war|\bdow\b/i },
  { key: "dofus", fr: "Dofus", en: "Dofus", match: /\bdofus\b/i },
] as const;
export type NoteGame = (typeof NOTE_GAMES)[number]["key"] | "site";

/** The games a group talks about, read from its title (groups keep their free title: nothing to add when writing a note). */
export function gamesOfGroup(g: NoteGroup): NoteGame[] {
  const hit = NOTE_GAMES.filter((x) => x.match.test(g.title.fr)).map((x) => x.key);
  // "WoW Forever" alone is not also a "WoW" group, unless the title names both ("WoW et WoW Forever").
  const games = hit.includes("wow-forever") && !/\bwow\b(?! forever)|world of warcraft/i.test(g.title.fr) ? hit.filter((k) => k !== "wow") : hit;
  return games.length ? games : ["site"];
}

/** A note narrowed to one game: only its groups about that game; null when it has none. */
export function noteForGame(n: ReleaseNote, game: NoteGame | null): ReleaseNote | null {
  if (!game) return n;
  const groups = n.groups.filter((g) => gamesOfGroup(g).includes(game));
  return groups.length ? { ...n, groups } : null;
}
