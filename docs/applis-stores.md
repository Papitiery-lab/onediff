# Applis 1DIFF (téléphone et Windows)

Une seule base de code : le site. Les applis l'affichent, donc chaque déploiement du site les met à jour.

## Étape 1 : PWA (fait)
- `src/app/manifest.ts` : nom, couleurs (nuit #120904), icônes (`public/app-icons/`, dont les versions « maskable » pour Android), raccourcis.
- `public/sw.js` : service worker léger. Pages toujours prises sur le réseau, page `public/offline.html` hors connexion, fichiers `/_next/static` et logo en cache. Monter `VERSION` pour vider les caches.
- `src/components/common/install-app.tsx` : bouton « Installer l'appli » dans le pied de page (Chrome, Edge, Android) et l'aide « Partager → Sur l'écran d'accueil » sur iPhone. Il enregistre aussi le service worker (en production seulement).

## Étape 2 : stores (comptes à créer par Martin)
| Store | Outil | Compte | Coût |
|---|---|---|---|
| Google Play | PWABuilder → paquet Android (TWA) | Google Play Console | 25 $ une fois |
| Microsoft Store | PWABuilder → paquet MSIX | Partner Center, compte individuel | gratuit |
| App Store | PWABuilder (iOS) ou Capacitor, avec un Mac | Apple Developer Program | 99 $/an |

- Android : PWABuilder donne un fichier `assetlinks.json` à publier dans `public/.well-known/` (empreinte de la clé de signature) pour enlever la barre d'adresse.
- iPhone : Apple refuse souvent une appli qui n'est qu'un site (règle 4.2). Prévoir des fonctions natives (notifications, widgets) avant d'y aller.
- Les stores demandent des captures d'écran, une politique de confidentialité et une adresse de contact.

## Microsoft Store (en cours, 06/12)
- Adresse du site à empaqueter : https://onediff.app (pas replay-lab-phi.vercel.app).
- Page de confidentialité : https://onediff.app/confidentialite (contact : `src/core/contact.ts`, contact@onediff.app).
- Captures d'écran : `public/app-screenshots/` (manifest) ; versions Store en 2732×1536 dans les fichiers du projet (`applis/microsoft-store/`).
- Compte : individuel gratuit via storedeveloper.microsoft.com (Martin). Avec Package ID, Publisher ID et Publisher display name, PWABuilder (pwabuilder.com → onediff.app → Windows) génère le paquet MSIX à téléverser dans Partner Center.
