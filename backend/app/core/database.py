"""Database engine / session management (async SQLAlchemy 2.0)."""

from __future__ import annotations

from collections.abc import AsyncGenerator
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings

_url = settings.resolved_database_url
if _url.startswith("postgresql://"):
    _url = _url.replace("postgresql://", "postgresql+asyncpg://", 1)
if _url.startswith("postgres://"):
    _url = _url.replace("postgres://", "postgresql+asyncpg://", 1)

if _url.startswith("sqlite"):
    Path(settings.sqlite_path if Path(settings.sqlite_path).is_absolute() else settings.sqlite_path).parent.mkdir(
        parents=True, exist_ok=True
    ) if not settings.database_url else None

engine = create_async_engine(_url, echo=False, future=True, pool_pre_ping=True)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    async with SessionLocal() as session:
        yield session


async def init_models() -> None:
    """Create tables if they do not exist (idempotent, used by dev/seed)."""
    from app.models.base import Base  # noqa: PLC0415  (avoid circular import)
    from app import models  # noqa: F401,PLC0415  (register all models)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
