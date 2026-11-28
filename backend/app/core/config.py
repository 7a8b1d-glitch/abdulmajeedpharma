"""Application configuration loaded from environment / .env file."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    """Runtime settings. Safe defaults let the app boot with zero configuration."""

    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Abdulmajeedpharma"
    app_short_name: str = "APH"
    app_env: str = "development"
    api_prefix: str = "/api/v1"

    # Database -------------------------------------------------------------
    database_url: str = ""
    sqlite_path: str = "backend/data/aph.sqlite3"

    # Security -------------------------------------------------------------
    jwt_secret: str = "dev-only-change-me"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60

    # Front-end build served by the API (single-port preview) --------------
    web_dist: str = "backend/webapp"
    cors_origins: str = "*"

    @property
    def resolved_database_url(self) -> str:
        if self.database_url:
            return self.database_url
        db_path = Path(self.sqlite_path)
        if not db_path.is_absolute():
            db_path = ROOT_DIR / db_path
        return f"sqlite+aiosqlite:///{db_path}"

    @property
    def is_sqlite(self) -> bool:
        return self.resolved_database_url.startswith("sqlite")

    @property
    def web_dist_path(self) -> Path:
        path = Path(self.web_dist)
        if not path.is_absolute():
            path = ROOT_DIR / path
        return path


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
