"""Assemble all API routers under /api/v1."""

from fastapi import APIRouter

from app.api.routes import admin, catalog

api_router = APIRouter()
api_router.include_router(catalog.router)
api_router.include_router(admin.router)
