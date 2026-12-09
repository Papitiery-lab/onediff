# Audit AoE IV à grande échelle (08/12/2026)

Rapport complet (Claude Doc) : https://claude.ai/artifact/Fm8fRJJAAAgPoRx2KF9RJK

## Échantillon

- 1 832 parties classées du patch 17.1 (12388), 9 166 fiches de joueurs, durée ≥ 8 min.
- 4 modes (1v1, 2v2, 3v3, 4v4) × 5 tranches de rang (Bronze–Argent, Or, Platine, Diamant, Conquérant),
  jusqu'à 100 parties par case, d'après la note moyenne de la partie (MMR s'il n'y en a pas).
- Sources : le flux public des parties récentes d'aoe4world (`/api/v0/games`, pages 6 à 19) et les parties du haut
  des classements solo et équipe. Résumés complets `players/{id}/games/{gid}/summary?camelize=true`.
- 2 430 requêtes en tout, une à la fois, 1,5 s d'écart, User-Agent 1DIFF (accord aoe4world du 05/12).
  89 parties ignorées (historique privé). Aucune donnée personnelle n'entre dans le dépôt : seulement des agrégats.

## Relancer (une fois par patch au plus)

```
node scripts/aoe4-audit/collect.mjs <dossier> 100 14          # NODE_USE_ENV_PROXY=1 derrière un proxy
AUDIT_DIR=<dossier> npx vitest run --config scripts/aoe4-audit/vitest.audit.config.ts
python3 -I scripts/aoe4-audit/analyse.py <dossier>
cp <dossier>/rank-marks.json src/games/aoe4/data/rank-marks.json
```

`extract.audit.ts` passe chaque fiche dans le vrai code d'analyse du site (Top 3, points forts, économie,
compositions) : les taux mesurés sont ceux que voient les joueurs. `AUDIT_TEXT=1` ajoute les textes.

## Ce qui a changé dans le site

| Règle | Avant (gagnants / perdants touchés) | Après |
| --- | --- | --- |
| Réserve | 43 % / 40 % | 16 % / 24 % (doit aussi dépasser l'équipe d'en face de 300) |
| Centre-ville à l'arrêt | 64 % / 67 % | 23 % / 34 % (au-delà des gagnants Conquérant, et moins de villageois que l'adversaire à 15:00) |
| Combats | 7 % / 57 % | 4 % / 50 % (seulement si tes échanges sont perdants) |
| Choix d'unités | 25 % / 23 % | 8 % / 20 % (même condition) |
| Priorités moyennes | 1,44 / 2,22 | 0,56 / 1,67 |

Le total d'impact du Top 3 classe mieux perdants et gagnants (AUC 0,73 → 0,78).
Les villageois dorés de l'Ordre du Dragon étaient ignorés partout (unit-kinds.ts corrige).
Nouveau bloc « Ce que font ceux qui gagnent à ton rang » (rank-marks.ts, rank-marks-view.tsx).

## Équipes et formulations (08/12, soir)

Décision de Martin : pas d'IA pour l'instant, on améliore les règles.

- Rôles en 2v2-4v4 (`analysis/team.ts`) : pression (≥ 15 unités d'armée à 10:00), défense (≥ 3 tours ou donjons avant 15:00), économie (≤ 4 unités ou 2e centre-ville avant 11:00), sinon polyvalent. Sur 1 392 parties d'équipe, la répartition des rôles décide peu (équipe sans pression : 45 % de victoires ; avec un joueur éco : 54 %).
- Le maillon faible décide beaucoup : une équipe dont le joueur le plus touché a perdu 15 villageois ou plus avant 20:00 gagne 16 % de ses parties ; celle dont l'économie la plus faible à 15:00 est sous la plus faible d'en face, 30 %.
- Nouvelle priorité « Couvre ton allié » : un allié perd ≥ 10 villageois avant 20:00 (≥ 1,5× la moyenne d'en face, ≥ 2× les tiens) pendant que tu as la plus grosse armée de l'équipe (≥ 10 unités en vie). Déclenchement : 4,2 % des gagnants, 12,8 % des perdants (lift 3,1).
- Raids : le texte dit quand l'équipe adverse te visait (tes alliés en ont perdu deux fois moins). Combats : le conseil propose d'attaquer avec tes alliés, nommés.
- Formulations (`analysis/phrasing.ts`) : chiffre d'abord, une action, 2 à 3 variantes par titre et conseil, choisies de façon stable par partie, joueur et règle.

Taux après ces changements (1 832 parties) :

| Règle | 1v1 gagnants / perdants | Équipe gagnants / perdants |
| --- | --- | --- |
| bank | 14,5 % / 17,5 % | 15,8 % / 24,6 % |
| idle | 16,4 % / 35,7 % | 23,6 % / 33,6 % |
| raids | 3,9 % / 27,7 % | 4,1 % / 37,7 % |
| fights | 5,2 % / 50,7 % | 3,6 % / 49,8 % |
| choices | 6,6 % / 21,1 % | 8,4 % / 19,2 % |
| cover | — | 4,2 % / 12,8 % |
| pros (1v1) | 13,4 % / 18,4 % | — |
