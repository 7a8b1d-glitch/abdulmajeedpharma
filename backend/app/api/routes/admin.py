"""Admin API routes (catalog management + dashboard metrics)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_session
from app.core.security import create_access_token, require_admin, verify_credentials
from app.models.catalog import Drug, DrugClass, Favorite
from app.services import catalog_service

router = APIRouter(prefix="/admin", tags=["admin"])


class LoginIn(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=128)


class DrugPatch(BaseModel):
    price_yer: int | None = Field(default=None, ge=0, le=10_000_000)
    rx: bool | None = None
    short_ar: str | None = Field(default=None, max_length=2000)
    warnings_ar: str | None = Field(default=None, max_length=4000)


@router.post("/login", summary="تسجيل دخول المسؤول")
async def login(payload: LoginIn):
    if not verify_credentials(payload.username, payload.password):
        raise HTTPException(401, "اسم المستخدم أو كلمة المرور غير صحيحة")
    return {
        "access_token": create_access_token(payload.username),
        "token_type": "bearer",
        "username": payload.username,
        "role": "administrator",
    }


@router.get("/dashboard", summary="لوحة الإدارة — مؤشرات")
async def dashboard(_: dict = Depends(require_admin), session: AsyncSession = Depends(get_session)):
    stats = await catalog_service.get_stats(session)
    price_stats = (
        await session.execute(
            select(func.min(Drug.price_yer), func.max(Drug.price_yer), func.avg(Drug.price_yer)).where(
                Drug.price_yer.isnot(None)
            )
        )
    ).one()
    favorites = (await session.execute(select(func.count(Favorite.id)))).scalar_one()
    per_class = (
        await session.execute(
            select(DrugClass.name_ar, func.count(Drug.id))
            .outerjoin(Drug, Drug.class_code == DrugClass.code)
            .group_by(DrugClass.id)
            .order_by(func.count(Drug.id).desc())
        )
    ).all()
    return {
        **stats,
        "favorites": favorites,
        "price_min": price_stats[0],
        "price_max": price_stats[1],
        "price_avg": round(float(price_stats[2]), 0) if price_stats[2] is not None else None,
        "per_class": [{"name": name, "count": count} for name, count in per_class],
    }


@router.get("/drugs", summary="إدارة الأدوية — قائمة كاملة")
async def admin_drugs(
    q: str | None = None,
    _: dict = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
):
    result = await catalog_service.search_drugs(session, query=q, page_size=100)
    return result


@router.patch("/drugs/{slug}", summary="تعديل سعر/ملاحظات دواء")
async def patch_drug(
    slug: str,
    payload: DrugPatch,
    _: dict = Depends(require_admin),
    session: AsyncSession = Depends(get_session),
):
    drug = (await session.execute(select(Drug).where(Drug.slug == slug))).scalar_one_or_none()
    if drug is None:
        raise HTTPException(404, "الدواء غير موجود")
    updates = payload.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(400, "لا توجد حقول للتحديث")
    for key, value in updates.items():
        setattr(drug, key, value)
    await session.commit()
    return {"slug": slug, "updated": list(updates.keys())}


@router.get("/export", summary="تصدير الكتالوج كـ JSON")
async def export_catalog(_: dict = Depends(require_admin), session: AsyncSession = Depends(get_session)):
    classes = await catalog_service.list_classes(session)
    result = await catalog_service.search_drugs(session, page_size=100)
    return {"classes": classes, "drugs": result["items"]}
