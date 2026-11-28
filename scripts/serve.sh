#!/usr/bin/env bash
# Serve the built APH app + API on one port (single-origin preview).
set -euo pipefail
cd "$(dirname "$0")/.."

PORT="${PORT:-8000}"

if [ ! -x .venv/bin/uvicorn ]; then
  echo "→ creating virtualenv and installing backend requirements"
  python3 -m venv .venv
  .venv/bin/pip install -r backend/requirements.txt
fi

if [ ! -f backend/webapp/index.html ]; then
  echo "→ building web app"
  ( cd web && { [ -d node_modules ] || npm install; } && npm run build )
fi

echo "→ APH on http://0.0.0.0:${PORT}"
exec .venv/bin/uvicorn app.main:app --app-dir backend \
  --host 0.0.0.0 --port "${PORT}" --proxy-headers --forwarded-allow-ips='*'
