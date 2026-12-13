# Recette nocturne

Chaque nuit (02 h 23 UTC) le workflow `.github/workflows/recette-nocturne.yml` lance `scripts/recette-nocturne.mjs` (Playwright) contre https://onediff.app. Gratuit : aucun appel à Claude. Le site tourne sur un petit serveur (VPS OVH) : la recette est étalée (2 pages à la fois, 1,2 s de pause, réglable par `CONCURRENCY` et `DELAY_MS`), dure une dizaine de minutes et ne teste que les pages du sitemap, dont les données sont en cache.

**Ce qui est testé** : toutes les pages du sitemap en FR (bureau et mobile) et en EN (bureau) ; statut HTTP, erreurs JS et console, requêtes internes en 4xx/5xx, images cassées, pages vides, texte-bouchon (`(translation not found)`, `undefined`, `NaN`…), débordement horizontal à 390 px, balises h1 ; les boutons de l'en-tête (thème, langue, recherche, liste des jeux) ; les liens internes trouvés sur les pages (150 au plus, hors pages de joueurs).

**Sortie** : pièce jointe du lancement (`report.md`, `results.json`, captures des pages en échec, gardées 14 jours), résumé du lancement, et une issue « Recette nocturne » (ouverte si ça casse, commentée chaque nuit, fermée quand tout est vert). Gravité : bloquant (site fermé, 5xx), majeur (erreur JS, image cassée, 4xx, page vide), mineur (débordement mobile, h1, bouton introuvable). Le lancement est rouge s'il y a un bloquant ou un majeur.

**Réglages** : secret facultatif `CRON_SECRET` (la valeur de `/opt/1diff/.env` sur le serveur, à copier sans l'afficher ; à remettre à jour si le secret change) pour tester aussi LoL et TFT, réservés aux comptes ; sans lui ces pages sont notées « info ». Lancement à la main : Actions > Recette nocturne > Run workflow (site et passes au choix). En local : `BASE_URL=http://localhost:3100 MAX_PAGES=30 node scripts/recette-nocturne.mjs` (Playwright installé).

**Ce que la recette ne fait pas** : connexions Steam, Discord, Battle.net et e-mail, paris en 1Coins, installation de l'appli, justesse des données (rangs, stats). Un passage Claude reste utile pour juger le contenu.
