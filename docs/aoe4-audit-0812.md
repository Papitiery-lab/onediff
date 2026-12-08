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
