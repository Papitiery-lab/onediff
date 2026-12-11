#!/usr/bin/env bash
# One-time setup of the VPS (Ubuntu 24.04). Run as root:  sudo bash setup.sh
# Installs Docker, a firewall, 4 GB of swap, the daily LoL tier-list job and /opt/1diff.
set -euo pipefail

apt-get update
apt-get install -y ca-certificates curl ufw cron unattended-upgrades
curl -fsSL https://get.docker.com | sh

# Firewall: SSH, HTTP, HTTPS only.
ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw allow 443/udp
ufw --force enable

# Safety swap (the VPS has 4 GB of RAM).
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# The deploy user (ubuntu) can run docker and owns /opt/1diff.
usermod -aG docker ubuntu
mkdir -p /opt/1diff && chown ubuntu:ubuntu /opt/1diff && cd /opt/1diff
# Daily job (was the Vercel cron): rebuilds the LoL tier list at 04:17.
# (The secret is read with grep, never by sourcing .env: values there may contain spaces or ";".)
cat > /etc/cron.d/1diff <<'C'
17 4 * * * root curl -fsS -m 600 -H "Authorization: Bearer $(grep '^CRON_SECRET=' /opt/1diff/.env | cut -d= -f2-)" http://127.0.0.1:3000/api/lol/tier-list >> /var/log/1diff-cron.log 2>&1
C
chmod 644 /etc/cron.d/1diff
echo "Done. Next: copy docker-compose.yml, Caddyfile and .env into /opt/1diff, then: docker compose up -d"
