"""Catalog API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_session
from app.schemas.catalog import DrugDetail, DrugSummary, FavoriteIn, SearchResult, Stats
from app.services import catalog_service

router = APIRouter(tags=["catalog"])


@router.get("/classes", summary="قائمة تصنيفات الأدوية")
async def get_classes(session: AsyncSession = Depends(get_session)):
    return await catalog_service.list_classes(session)


@router.get("/drugs", response_model=SearchResult, summary="بحث وتصفية الأدوية")
async def search_drugs(
    q: str | None = Query(None, max_length=120, description="نص البحث (عربي أو إنجليزي)"),
    class_code: str | None = Query(None, alias="class"),
    rx: bool | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100, alias="pageSize"),
    sort: str = Query("name", pattern="^(name|price_asc|price_desc)$"),
    session: AsyncSession = Depends(get_session),
):
    return await catalog_service.search_drugs(
        session, query=q, class_code=class_code, rx=rx, page=page, page_size=page_size, sort=sort
    )


@router.get("/stats", response_model=Stats, summary="إحصاءات الكتالوج")
async def get_stats(session: AsyncSession = Depends(get_session)):
    return await catalog_service.get_stats(session)


@router.get("/favorites", summary="الأدوية المفضلة لجهاز")
async def get_favorites(device_id: str = Query(..., alias="deviceId"), session: AsyncSession = Depends(get_session)):
    return await catalog_service.list_favorites(session, device_id)


@router.post("/favorites", summary="إضافة أو إزالة دواء من المفضلة")
async def toggle_favorite(payload: FavoriteIn, session: AsyncSession = Depends(get_session)):
    return await catalog_service.toggle_favorite(session, payload.device_id, payload.drug_slug)


@router.get("/drugs/{slug}", response_model=DrugDetail, summary="تفاصيل دواء")
async def get_drug(slug: str, session: AsyncSession = Depends(get_session)):
    drug = await catalog_service.get_drug(session, slug)
    if drug is None:
        raise HTTPException(status_code=404, detail="الدواء غير موجود")
    return drug


@router.get("/alternatives", response_model=list[DrugSummary], summary="بدائل بنفس المادة الفعالة")
async def get_alternatives(slug: str, session: AsyncSession = Depends(get_session)):
    drug = await catalog_service.get_drug(session, slug)
    if drug is None:
        return []
    result = await catalog_service.search_drugs(session, query=drug["generic_name_en"], page_size=10)
    return [item for item in result["items"] if item["slug"] != slug]
