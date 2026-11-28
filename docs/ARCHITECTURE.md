# APH — Architecture

**Owner:** Dr. Abdulmajeed Abdullah Almakhedhi · **App:** APH (عبدالمجيد للصيدلة)

## 1. Overview

APH is an Arabic-first pharmaceutical reference platform. The current build is a
complete, runnable vertical slice:

```
Browser / Android PWA
        │  (same origin — no cross-site calls, no allowed-host issues)
        ▼
FastAPI  ──────────────►  SQLite (dev)  /  PostgreSQL (prod)
  /api/v1/*                         database/schema_postgres.sql
  /*  → backend/webapp (built React app)
```

A single server process serves both the JSON API and the pre-built front-end, so
the whole product runs behind one port — simple to preview, deploy and proxy.

## 2. Front-end (`web/`)

- **React 18 + TypeScript (strict) + Vite 5**, `dir="rtl"`, Arabic-first UI.
- **Design system** in `web/src/styles/global.css`: APH palette (Deep Navy
  `#102A43`, Medical Blue `#168AAD`, Turquoise `#20B8B0`, Success Green
  `#249B78`), light/dark themes driven by `data-theme`, phone-shaped shell that
  widens gracefully to desktop (`--shell-width: 1120px`).
- **Font:** IBM Plex Sans Arabic, self-hosted via `@fontsource` (no external CDN).
- **Routing:** React Router 6 — `/`, `/search`, `/categories`, `/drug/:slug`,
  `/favorites`, `/assistant`, `/settings`, `/admin`.
- **State:** lightweight React context (`lib/app-context.tsx`) holding theme,
  favourites (server-synced, optimistic) and toasts. No global store needed.
- **PWA:** `manifest.webmanifest` (standalone, portrait, Arabic, shortcuts),
  installable icons (any + maskable), and `sw.js` — cache-first static assets,
  network-first catalog API with offline fallback.

### Pages

| Page | Purpose |
|------|---------|
| Home | Hero with live stats, search, quick tags, class grid, popular drugs, disclaimer |
| Search | Debounced text search, class chips, OTC/Rx filter, price sort, pagination |
| Categories | Full class list with counts |
| Drug detail | Specs, dosage by population, indications, contraindications, side effects, warnings, pregnancy, storage, manufacturer, alternatives |
| Favorites | Server-synced list per anonymous device id |
| Assistant | Deterministic on-catalog assistant: dosage / alternatives / warnings / class lookups |
| Settings | Theme, live server health, catalog stats, clear local data, admin link |
| Admin | JWT login, KPI dashboard, per-class distribution, inline price editing |

## 3. Backend (`backend/`)

- **FastAPI 0.115** + **SQLAlchemy 2 async** + **Pydantic v2**.
- **Layout:** `app/api/routes` (thin HTTP layer) → `app/services` (business logic,
  search, seeding) → `app/models` (ORM) → `app/schemas` (response contracts).
- **Models:** `drug_classes`, `drugs`, `drug_sections` (indications /
  contraindications / side-effects bullets), `drug_dosage` (per population),
  `favorites` (device-scoped). All bilingual `*_ar`/`*_en`, stable text `slug`.
- **Database portability:** SQLite file for local dev (`backend/data/aph.sqlite3`),
  PostgreSQL via `DATABASE_URL=postgresql+asyncpg://…` in production.
  `database/schema_postgres.sql` mirrors the ORM for direct provisioning.
- **Startup:** `create_all` + idempotent seed from `data/drugs_seed.json`;
  seeding never blocks boot.
- **Auth:** bcrypt-free PBKDF2 demo credential + HS256 JWT with role claim;
  production path is Supabase Auth → `docs/SECURITY.md`.
- **SPA hosting:** if `backend/webapp/index.html` exists the app mounts
  `/assets` and a catch-all that serves files or falls back to `index.html`
  (client-side routing works on refresh/deep links).

## 4. Search

`ILIKE` across Arabic + English brand names, generic names, tags and
manufacturer, plus class / Rx filters and price sorting. PostgreSQL deployments
can add `pg_trgm` GIN indexes (see `database/schema_postgres.sql`) for
sub-10 ms scans at scale — the query shape is unchanged.

## 5. Data provenance

- Single source: `data/drugs_seed.json` (15 drugs, 10 classes, bilingual).
- Content modelled per section so a doctor/pharmacist can review each bullet.
- `docs/DATA_DISCLAIMER.md` states the demo/educational nature of the data.

## 6. Roadmap (next)

1. Real catalog import (CSV/Excel) + review workflow (`content_reviews`).
2. Supabase Auth, role management, audit log.
3. Barcode / OCR drug lookup (mobile wrapper around the same API).
4. Native Flutter shell for the Android store, consuming this API.
5. AI RAG over `scientific_sources` for the assistant.
