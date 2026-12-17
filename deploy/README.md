# Héberger 1DIFF sur un VPS (sans Vercel)

Le site tourne dans Docker sur un petit VPS (OVHcloud VPS-1, Ubuntu 24.04). À chaque fusion sur `main`, GitHub Actions
compile le site, publie l'image sur ghcr.io et relance le serveur (`.github/workflows/deploy.yml`). Caddy gère le HTTPS.
La base reste sur Neon.

## 1. Préparer le serveur (une fois)

1. Se connecter en SSH (`ssh ubuntu@<IP>`), puis lancer `deploy/setup.sh` en root (Docker, pare-feu, 4 Go de swap, tâche cron LoL).
2. Créer `/opt/1diff` et y copier `deploy/docker-compose.yml` et `deploy/Caddyfile`.
3. Créer `/opt/1diff/.env` d'après `deploy/.env.example` (mêmes valeurs que les variables Vercel). `chmod 600 .env`.
4. Image publique : sur GitHub, Packages > onediff > Package settings > « Change visibility » > Public (le dépôt est public),
   ou `docker login ghcr.io` sur le serveur avec un jeton en lecture.

## 2. Secrets GitHub (Settings > Secrets and variables > Actions)

- Secrets : `VPS_HOST` (adresse IP), `VPS_USER` (ex. `ubuntu`), `VPS_SSH_KEY` (clé privée dédiée au déploiement). Aucun secret du site n'est nécessaire au build.
- Variable : `NEXT_PUBLIC_DONATE_URL` (lien Ko-fi).

## 3. DNS (garder le DNS de Vercel, sans transférer le domaine)

Le domaine reste enregistré chez Vercel (transfert bloqué ~60 jours). Dans Vercel > Domains > onediff.app > DNS Records :
retirer le domaine du projet Vercel, puis mettre `A @ → <IP du VPS>` et `www` en `A → <IP>` (ou CNAME vers `onediff.app`).
Ne PAS toucher aux autres enregistrements : MX et SPF d'ImprovMX (contact@), DKIM `resend._domainkey`, CNAME `rsend` et `send`,
TXT `_dmarc` (e-mails de connexion Resend). Caddy obtient le certificat tout seul dès que le DNS pointe sur le serveur.

## 4. Ouvrir ou fermer le site

`SITE_ACCESS=invite` dans `/opt/1diff/.env` = page « bêta fermée » pour les visiteurs sans connexion.
Pour ouvrir à tout le monde : supprimer la ligne puis `cd /opt/1diff && docker compose up -d --force-recreate app`.

## 5. Au quotidien

- Logs : `docker compose logs -f app` ; état : `docker compose ps` ; mémoire : `free -h`.
- Le cron LoL (tier list) tourne à 4 h 17 (`/etc/cron.d/1diff`, journal `/var/log/1diff-cron.log`).
- Le cache `use cache` est en mémoire : il est vidé à chaque redémarrage (première visite plus lente après un déploiement).
- Rappels OAuth (Steam, Discord, Battle.net) : inchangés, l'adresse reste `https://onediff.app`.

## Mise en ligne sans coupure (blue/green)

Depuis le 17/12, chaque fusion sur `main` lance `deploy/release.sh` sur le serveur : deux copies du site (`app` et `app2`) se relaient.
La copie au repos démarre sur la nouvelle image, attend d'être saine, lit une fois les pages lentes (route `/api/aoe4/warm` et pages d'accueil), puis reçoit le trafic
(Caddy relit `upstream.caddy`, sans coupure) ; l'ancienne copie s'arrête en dernier. Si la nouvelle ne démarre pas, l'ancienne reste en ligne et le déploiement échoue.

- Copie en ligne : `cat /opt/1diff/active` (`app` ou `app2`).
- Retour arrière à la main : `cd /opt/1diff && docker compose up -d <ancienne copie> && echo "reverse_proxy <ancienne copie>:3000" > upstream.caddy && docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile`.
- Le cron LoL appelle `https://onediff.app/api/lol/tier-list` (le port 3000 n'est plus ouvert sur le serveur).
