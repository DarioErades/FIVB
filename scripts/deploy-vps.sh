#!/usr/bin/env bash
# Deploys the current working tree to the VPS and rebuilds the Coolify
# service, without needing a git remote or Docker registry push.
#
# Usage:
#   COOLIFY_API_TOKEN=xxxx ./scripts/deploy-vps.sh
#
# Get/rotate the token in Coolify: Keys & Tokens -> API tokens.
set -euo pipefail

VPS_HOST="administrador@vps.darioerades.es"
REMOTE_DIR="/home/administrador/proyectos/fivb"
SERVICE_UUID="pwickavpoisfnxi7mtbkqj7m"

if [ -z "${COOLIFY_API_TOKEN:-}" ]; then
  echo "Set COOLIFY_API_TOKEN first (Coolify -> Keys & Tokens -> API tokens)." >&2
  exit 1
fi

cd "$(dirname "$0")/.."

echo "==> Packaging source"
tar --exclude='node_modules' --exclude='dist' --exclude='.git' --exclude='.claude' -czf /tmp/fivb-src.tar.gz .

echo "==> Uploading to VPS"
scp /tmp/fivb-src.tar.gz "$VPS_HOST:/tmp/fivb-src.tar.gz"

echo "==> Replacing source on VPS"
ssh "$VPS_HOST" "rm -rf $REMOTE_DIR/src $REMOTE_DIR/public $REMOTE_DIR/tests $REMOTE_DIR/docs && \
  tar -xzf /tmp/fivb-src.tar.gz -C $REMOTE_DIR && rm /tmp/fivb-src.tar.gz"

echo "==> Rebuilding and restarting the Coolify service"
ssh "$VPS_HOST" "curl -s -X POST -H 'Authorization: Bearer $COOLIFY_API_TOKEN' \
  http://localhost:8000/api/v1/services/$SERVICE_UUID/restart"

echo
echo "==> Done. Check https://fivb.darioerades.es"
