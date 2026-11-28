"""FastAPI application entry point.

When `web/dist` exists (production build) the same server also hosts the web
app, so a single port serves both the UI and the API — ideal for previews and
simple deployments.
"""

from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi import Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.api_router import api_router
from app.core.config import settings
from app.core.database import init_models
from app.services.catalog_service import seed_from_json


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_models()
    from app.core.database import SessionLocal

    async with SessionLocal() as session:
        try:
            await seed_from_json(session)
        except Exception as exc:  # pragma: no cover - seed must never block boot
            print(f"[startup] seed skipped: {exc}")
    yield


app = FastAPI(
    title="Abdulmajeedpharma API",
    description="واجهة برمجية لكتالوج الأدوية — منصة عبدالمجيد للصيدلة",
    version="1.0.0",
    lifespan=lifespan,
)

@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
    if request.url.path.startswith("/assets/"):
        response.headers.setdefault("Cache-Control", "public, max-age=31536000, immutable")
    elif response.headers.get("content-type", "").startswith("text/html"):
        response.headers.setdefault("Cache-Control", "no-cache")
    return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if settings.cors_origins == "*" else [o.strip() for o in settings.cors_origins.split(",")],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["system"])
async def health() -> dict:
    return {"status": "ok", "app": settings.app_name, "env": settings.app_env}


@app.get("/download/{filename}", tags=["app"], include_in_schema=False)
async def download_apk(filename: str):
    """Serve the signed Android build with the MIME type Android expects."""
    safe = Path(filename).name  # no traversal: strip any directory component
    candidate = settings.web_dist_path / "download" / safe
    if candidate.suffix.lower() != ".apk" or not candidate.is_file():
        return JSONResponse({"detail": "الملف غير موجود"}, status_code=404)
    return FileResponse(
        candidate,
        media_type="application/vnd.android.package-archive",
        filename=safe,
        headers={"Cache-Control": "public, max-age=3600"},
    )


@app.get("/api", tags=["system"])
async def api_index() -> dict:
    return {"name": settings.app_name, "docs": "/docs", "prefix": settings.api_prefix}


app.include_router(api_router, prefix=settings.api_prefix)

_dist = settings.web_dist_path
if (_dist / "index.html").exists():
    assets = _dist / "assets"
    if assets.exists():
        app.mount("/assets", StaticFiles(directory=assets), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def spa(full_path: str):
        # Confine static serving to the build directory: reject any path that
        # resolves outside it (../ traversal, encoded or otherwise).
        if full_path:
            candidate = (_dist / full_path).resolve()
            try:
                candidate.relative_to(_dist.resolve())
            except ValueError:
                return JSONResponse({"detail": "المسار غير صالح"}, status_code=404)
            if candidate.is_file():
                return FileResponse(candidate)
        return FileResponse(_dist / "index.html")

else:  # pragma: no cover - dev mode without built front-end

    @app.get("/", include_in_schema=False)
    async def root() -> JSONResponse:
        return JSONResponse(
            {"app": settings.app_name, "message": "الواجهة غير مبنية بعد — شغّل الناشر ثم أعد تشغيل الخادم."}
        )
