# Replay Lab

Site e-sport sans pub, non commercial et open source : profils joueurs, analyse de parties à partir des statistiques, patch notes lisibles, tier lists et e-sport. Premier jeu : **Age of Empires IV**, puis League of Legends.

## Ce qui marche aujourd'hui

- Recherche d'un joueur AoE IV par pseudo ou identifiant aoe4world (`/aoe4/recherche?q=…`).
- Page profil : classements par mode et 20 dernières parties (`/aoe4/joueurs/8916202`).
- Analyse d'une partie : timings d'âge, villageois, ressources non dépensées, combats, APM, avec points forts et points à travailler (`/aoe4/joueurs/8916202/parties/263557723`).

Les seuils de l'analyse sont provisoires (`src/lib/analysis/aoe4.ts`). Ils seront remplacés par les moyennes des joueurs de même Elo et de même civilisation.

## Sources de données

- [aoe4world](https://aoe4world.com/api) : profils, parties, classements.
- Le détail d'une partie vient de la route de résumé du site aoe4world, qui ne fait pas partie de l'API documentée. **L'accord d'aoe4world est à obtenir avant une mise en ligne publique.**

## Lancer le projet

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # tests de l'analyse sur une vraie partie
```

Derrière un proxy HTTP (environnement cloud), lancez Node avec `NODE_USE_ENV_PROXY=1`.

## Interface et animations

- [shadcn/ui](https://ui.shadcn.com) (MIT) pour les composants, Tailwind CSS v4.
- [GSAP](https://gsap.com) (licence gratuite « Standard No Charge » de Webflow) pour les animations, désactivées si le système demande moins de mouvement.
- Fluid Functionalism et Aceternity UI : pas encore utilisés, leur licence ne permet pas clairement de publier leur code dans un dépôt public.

## Mentions

Age of Empires IV © Microsoft Corporation. Replay Lab a été créé selon les [Game Content Usage Rules](https://www.xbox.com/en-US/developers/rules) de Microsoft. Il n'est ni approuvé ni affilié à Microsoft.
