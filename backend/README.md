# APH Backend (FastAPI)

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000
```

- REST API under `/api/v1` (see `/docs`)
- Serves the built web app from `backend/webapp` on the same port
- SQLite by default (`backend/data/aph.sqlite3`); set `DATABASE_URL` for PostgreSQL
- Seed: `cd backend && python -m scripts.seed [--reset]`
- Tests: `cd backend && ../.venv/bin/python -m pytest -q`
