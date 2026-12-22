import type { BuildOrder } from "./types";

/**
 * Builds written on 1DIFF from a creator's video (Martin, 22/12), shown first beside the aoe4guides builds,
 * with the same shape so the build page, the timer and the overlay read them as they are. Steps are copied
 * from what the video says: a number the video does not give stays empty (no game times here, the video gives none).
 */
export const LOCAL_BUILDS: BuildOrder[] = [
  {
    // Jeando Tutos, 26/07/2026, https://youtu.be/aRvS6nnLtU4 (subtitles read on 22/12). Desert Raider cost and
    // Atabeg effect checked against data.aoe4world on 22/12 (patch 17.1): 80 food, 50 wood, 50 gold; +25 % health.
    id: "1diff-atabeg",
    local: true,
    title: "Atabeg",
    description:
      "Pression en âge II avec seulement des pilleurs du désert, renforcés par les Atabegs de l'aile des conseillers (+25 % de points de vie aux unités formées dans le bâtiment où ils sont en garnison). Bon contre les civs à cavalerie et quand on se bat en âge II, par exemple contre les Français ou Jeanne d'Arc.",
    civ: "AYY",
    strategy: "Timing Attack",
    video: "https://youtu.be/aRvS6nnLtU4",
    creatorName: "Jeando Tutos",
    author: "Jeando Tutos",
    authorUid: "1diff",
    views: 0,
    score: 0,
    steps: [
      {
        type: "age",
        age: 1,
        steps: [
          { villagers: "6", food: "6", description: "Les 6 premiers villageois à la nourriture : 2 construisent le moulin, 4 vont aux baies. L'éclaireur ramène les moutons et explore." },
          { villagers: "8", food: "6", gold: "2", description: "Les 2 villageois suivants à l'or." },
          { description: "Tous les suivants aux moutons (pas aux baies), puis au bois dès que tu peux cliquer l'âge II." },
        ],
      },
      {
        type: "ageUp",
        age: 1,
        steps: [
          { description: "Âge II avec l'aile des conseillers (Atabeg). Juste après : 4 aux baies, 2 à l'or, tous les autres au bois (les 2 autres des baies et ceux des moutons). Point de ralliement du forum sur le bois." },
        ],
      },
      {
        type: "age",
        age: 2,
        steps: [
          { description: "Quand l'écurie devient possible : 5 à la nourriture, et 3 villageois du bois construisent un poste avancé sur l'or pour y être 5. Recherche la brouette." },
          { food: "9", wood: "5", gold: "3", description: "Répartition donnée dans la vidéo (il conseille plutôt 8 à la nourriture). Les 3 Atabegs arrivent." },
          { description: "Première écurie au plus vite, un Atabeg dedans et un autre en garnison dans le forum (protégé, une flèche de plus). Aucun dans l'archerie ni la caserne. Pilleurs du désert en continu (80 nourriture, 50 bois, 50 or)." },
          { description: "Jusqu'à 3 écuries : pilleurs du désert et un peu de cavalerie légère (chameaux plus tard). Un Atabeg dans chaque écurie." },
          { description: "À la 3e écurie, plus de villageois à la nourriture : poste avancé, moulin et 2e buisson de baies (10 sur les baies). Poste avancé si les baies sont devant." },
          { description: "Pilleurs en continu, un peu de cavalerie légère contre les archers. Contre les piquiers : frappe et recule. En mode épée, les pilleurs battent la cavalerie légère grâce à leurs points de vie en plus ; la cavalerie légère encaisse devant." },
          { description: "N'oublie pas les technologies économiques. 5 à l'or, c'est juste pour 3 écuries : prévois 6 à 7, ou 8 à 9 avec les technologies militaires." },
        ],
      },
    ],
  },
];
