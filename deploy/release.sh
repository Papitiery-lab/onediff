#!/usr/bin/env bash
# Release without downtime. Run on the VPS by the "Deploy (VPS)" workflow, after it has copied the new
# docker-compose.yml and Caddyfile next to .env as *.new files.
#
# Two copies of the site (`app` and `app2`) take turns: the idle one is started on the new image, waits until it is healthy,
# reads the slow pages once (the same job as the hourly /api/aoe4/warm), and only then gets the traffic (Caddy reload, graceful).
# The old copy is stopped last. If the new copy does not come up, nothing changes for visitors and the script fails.
set -euo pipefail
cd /opt/1diff

dc() { docker compose "$@"; }

# 1. New compose file: kept only if it is valid (the old one stays as docker-compose.yml.avant-release).
if [ -f docker-compose.yml.new ]; then
  cp docker-compose.yml docker-compose.yml.avant-release
  mv docker-compose.yml.new docker-compose.yml
  dc config -q
fi
[ -f Caddyfile.new ] && mv Caddyfile.new Caddyfile.pending || true

# 2. Which copy is live? (first release: the old single `app`)
active=$(cat active 2>/dev/null || echo app)
[ "$active" = app ] && next=app2 || next=app
[ -f upstream.caddy ] || echo "reverse_proxy $active:3000" > upstream.caddy

# 3. The web server must see upstream.caddy and the new Caddyfile (first release: recreate it once, a few seconds).
if ! docker inspect 1diff-caddy-1 --format '{{range .Mounts}}{{.Destination}} {{end}}' | grep -q upstream.caddy; then
  [ -f Caddyfile.pending ] && cp Caddyfile.pending Caddyfile
  dc up -d --no-deps caddy
fi

# 4. Start the idle copy on the new image and wait for its health check.
dc pull app app2
dc up -d --no-deps --force-recreate "$next"
cid=$(dc ps -q "$next")
for i in $(seq 1 60); do
  st=$(docker inspect "$cid" --format '{{.State.Health.Status}}' 2>/dev/null || echo none)
  [ "$st" = healthy ] && break
  sleep 3
done
if [ "$st" != healthy ]; then
  echo "La nouvelle copie ($next) n'est pas saine : on garde $active."
  dc logs --tail 40 "$next" || true
  dc stop "$next" || true
  exit 1
fi

# 5. Warm it: the cron route (AoE IV, pronostics, videos, WoW PvP ladders), then the pages visitors open first.
timeout 330 docker exec "$cid" node -e '
const base = "http://127.0.0.1:3000";
const get = async (p, h) => { try { const r = await fetch(base + p, { headers: h }); await r.text(); return r.status; } catch (e) { return "erreur"; } };
(async () => {
  console.log("warm", await get("/api/aoe4/warm", { authorization: "Bearer " + process.env.CRON_SECRET }));
  for (const p of ["/", "/en", "/aoe4", "/aoe4/civilisations", "/aoe4/classements", "/wow/pvp", "/wow/pvp?mode=2v2", "/wow/pvp?mode=3v3", "/wow/pvp?mode=rbg", "/wow/pvp?mode=blitz", "/pronostics", "/pokemon-champions", "/dow4", "/dow4/videos", "/lol"]) console.log(p, await get(p));
})();
' || echo "Chauffage incomplet (on continue : la copie est saine)."

# 5b. Healthy and warm: give it the traffic.
echo "reverse_proxy $next:3000" > upstream.caddy.new
cat upstream.caddy.new > upstream.caddy && rm -f upstream.caddy.new
if [ -f Caddyfile.pending ]; then
  if dc exec -T caddy caddy validate --config /dev/stdin --adapter caddyfile < Caddyfile.pending; then cp Caddyfile.pending Caddyfile; else echo "Caddyfile invalide : l'ancien reste."; fi
  rm -f Caddyfile.pending
fi
dc exec -T caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
echo "$next" > active

# 6. Old copy out (it finishes its requests: stop_grace_period 30 s).
sleep 5
dc stop "$active" || true
docker image prune -f >/dev/null
echo "En ligne : $next."
