# APH — Development Status

**Branch:** `arena/dda4b6f1-abdulmajeedpharma` · **Date:** 2026-11-28

Status values: IMPLEMENTED · TESTED · REQUIRES_EXTERNAL_CONFIGURATION · NOT_IMPLEMENTED

## Web app (`web/`)

| Item | Status | Notes |
|------|--------|-------|
| Build & typecheck | TESTED | `tsc --noEmit` clean, `vite build` OK (~224 KB JS / 44 KB CSS gzip 72/16) |
| Home (hero, stats, quick tags, classes, popular) | TESTED | Rendered in headless DOM check against live API |
| Search (debounce, class chips, Rx filter, sort, paging) | TESTED | `/search?q=بنادول` → 1 result, `/search?class=antibiotic` → 3 |
| Categories | TESTED | 10 rows |
| Drug detail (dosage, indications, contraindications, side effects, warnings, alternatives) | TESTED | `/drug/augmentin-625` renders all sections + alternatives |
| Favorites (server-synced, optimistic) | TESTED | API toggle + list verified |
| Assistant | TESTED | "جرعة بنادول للأطفال" → correct dosage answer from catalog |
| Settings (theme, health, stats) | TESTED | 7 rows, dark/light toggle |
| PWA (manifest, icons, service worker) | TESTED | All assets served 200; installable; offline fallback |

## Backend (`backend/`)

| Item | Status | Notes |
|------|--------|-------|
| FastAPI app + lifespan seed | TESTED | Boots, seeds 15 drugs / 10 classes |
| Catalog API | TESTED | Search AR/EN, filters, sort, paging, detail, alternatives |
| Favorites API | TESTED | Device-scoped toggle |
| Admin API (JWT) | TESTED | Login, dashboard, list, patch, 401/403/422 paths |
| Test suite | TESTED | **14 passed** |
| PostgreSQL portability | IMPLEMENTED | `database/schema_postgres.sql`; ORM is dialect-agnostic |
| PostgreSQL live run | REQUIRES_EXTERNAL_CONFIGURATION | Needs a server; SQLite is the default dev path |

## Deployment

| Item | Status | Notes |
|------|--------|-------|
| Single-port serving (API + SPA) | TESTED | Deep links (`/favorites`, `/drug/…`) return 200 and render |
| Dockerfile / compose | IMPLEMENTED | Not built here (no Docker daemon in sandbox) |
| CI | NOT_IMPLEMENTED | Planned: pytest + tsc + build |

## Data

| Item | Status | Notes |
|------|--------|-------|
| `data/drugs_seed.json` | TESTED | 15 drugs, 10 classes, bilingual, idempotent seed |
| Clinical review | REQUIRES_EXTERNAL_CONFIGURATION | Needs pharmacist sign-off before production |

## Not yet built

- Supabase Auth (real accounts, roles) — demo JWT in place
- CSV/Excel import pipeline and review workflow
- Barcode scanner / OCR
- Native Flutter shell (the API is ready for it)
- AI RAG assistant (current assistant is deterministic over the catalog)
