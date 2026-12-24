#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
[ -f "$here/deploy.env" ] || { echo "Missing $here/deploy.env (see deploy.env.example)"; exit 1; }
# shellcheck source=/dev/null
source "$here/deploy.env"
: "${SERVER:?missing from deploy.env}" "${DOMAIN:?missing from deploy.env}"
app=/srv/apps/portfolio
api=backend/PortfolioApi
commit="$(git -C "$repo" rev-parse --short HEAD)"

if [ -n "$(git -C "$repo" status --porcelain -- "$api")" ]; then
  echo "Warning: the API has uncommitted changes. Only commit $commit is deployed."
fi

echo "== Checking server"
ssh "$SERVER" "test -f $app/.env" || { echo "Missing $app/.env on the server (see README, Deployment)"; exit 1; }

echo "== Sending code ($commit)"
ssh "$SERVER" "rm -rf $app/src.new && mkdir -p $app/src.new"
git -C "$repo/$api" archive --format=tar HEAD -- . ':(exclude)appsettings.Development.json' | ssh "$SERVER" "tar -x -C $app/src.new"
scp -q "$here/compose.yml" "$SERVER:$app/compose.yml"
sed "s/^DOMAIN /$DOMAIN /" "$here/site.caddy" | ssh "$SERVER" "cat > /srv/platform/sites/portfolio.caddy"

echo "== Building and starting"
ssh "$SERVER" "set -e; cd $app; rm -rf src.old; [ -d src ] && mv src src.old; mv src.new src
  docker compose up -d --build --remove-orphans
  docker exec caddy caddy reload --config /etc/caddy/Caddyfile"

echo "== Checking https://$DOMAIN/api/projects"
for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null "https://$DOMAIN/api/projects"; then
    echo "OK: the API ($commit) is running at https://$DOMAIN"; exit 0
  fi
  sleep 3
done
echo "No answer. Logs: ssh $SERVER 'docker logs --tail 50 portfolio-api'"
exit 1
