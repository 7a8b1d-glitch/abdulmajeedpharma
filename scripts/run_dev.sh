#!/usr/bin/env bash
# Start the API (serving the built app) and the Vite dev server side by side.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -d .venv ]; then
  python3 -m venv .venv
  .venv/bin/pip install -r backend/requirements.txt
fi

.venv/bin/uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000 &
API_PID=$!
trap 'kill $API_PID 2>/dev/null || true' EXIT

cd web
[ -d node_modules ] || npm install
npm run dev
