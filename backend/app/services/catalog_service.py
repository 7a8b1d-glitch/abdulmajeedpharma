"""Catalog service — query, search, filter, stats and seeding."""

from __future__ import annotations

import json
from pathlib import Path

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import ROOT_DIR
from app.models.catalog import Drug, DrugClass, DrugDosage, DrugSection, Favorite

SEED_PATH = ROOT_DIR / "data" / "drugs_seed.json"


def drug_to_dict(drug: Drug, class_name: str | None = None) -> dict:
    return {
        "slug": drug.slug,
        "brand_name_ar": drug.brand_name_ar,
        "brand_name_en": drug.brand_name_en,
        "generic_name_ar": drug.generic_name_ar,
        "generic_name_en": drug.generic_name_en,
        "class_code": drug.class_code,
        "class_name_ar": class_name or (drug.drug_class.name_ar if drug.drug_class else ""),
        "manufacturer": drug.manufacturer,
        "country": drug.country,
        "form": drug.form,
        "strength": drug.strength,
        "pack_size": drug.pack_size,
        "price_yer": drug.price_yer,
        "rx": drug.rx,
        "short_ar": drug.short_ar,
        "tags": drug.tags,
    }


def drug_to_detail(drug: Drug, class_name: str | None = None) -> dict:
    data = drug_to_dict(drug, class_name)
    data.update(
        {
            "indications_ar": drug.indications_ar,
            "contraindications_ar": drug.contraindications_ar,
            "side_effects_ar": drug.side_effects_ar,
            "dosage_ar": [{"group": d.group_ar, "text": d.text_ar} for d in drug.dosage],
            "warnings_ar": drug.warnings_ar,
            "pregnancy_ar": drug.pregnancy_ar,
            "storage_ar": drug.storage_ar,
        }
    )
    return data


async def list_classes(session: AsyncSession) -> list[dict]:
    rows = await session.execute(
        select(DrugClass, func.count(Drug.id))
        .outerjoin(Drug, Drug.class_code == DrugClass.code)
        .group_by(DrugClass.id)
        .order_by(DrugClass.id)
    )
    return [
        {
            "code": cls.code,
            "name_ar": cls.name_ar,
            "name_en": cls.name_en,
            "icon": cls.icon,
            "drug_count": count,
        }
        for cls, count in rows.all()
    ]


def _apply_search(stmt, query: str | None, class_code: str | None, rx: bool | None):
    if query:
        like = f"%{query.strip()}%"
        stmt = stmt.where(
            or_(
                Drug.brand_name_ar.ilike(like),
                Drug.brand_name_en.ilike(like),
                Drug.generic_name_ar.ilike(like),
                Drug.generic_name_en.ilike(like),
                Drug.tags_csv.ilike(like),
                Drug.manufacturer.ilike(like),
            )
        )
    if class_code:
        stmt = stmt.where(Drug.class_code == class_code)
    if rx is not None:
        stmt = stmt.where(Drug.rx == rx)
    return stmt


async def search_drugs(
    session: AsyncSession,
    query: str | None = None,
    class_code: str | None = None,
    rx: bool | None = None,
    page: int = 1,
    page_size: int = 20,
    sort: str = "name",
) -> dict:
    page = max(1, page)
    page_size = max(1, min(100, page_size))

    count_stmt = _apply_search(select(func.count(Drug.id)), query, class_code, rx)
    total = (await session.execute(count_stmt)).scalar_one()

    stmt = _apply_search(
        select(Drug).options(selectinload(Drug.drug_class), selectinload(Drug.sections), selectinload(Drug.dosage)),
        query,
        class_code,
        rx,
    )
    if sort == "price_asc":
        stmt = stmt.order_by(Drug.price_yer.is_(None), Drug.price_yer.asc(), Drug.brand_name_ar)
    elif sort == "price_desc":
        stmt = stmt.order_by(Drug.price_yer.is_(None), Drug.price_yer.desc(), Drug.brand_name_ar)
    else:
        stmt = stmt.order_by(Drug.brand_name_ar)

    stmt = stmt.offset((page - 1) * page_size).limit(page_size)
    drugs = (await session.execute(stmt)).scalars().unique().all()

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": [drug_to_dict(d) for d in drugs],
    }


async def get_drug(session: AsyncSession, slug: str) -> dict | None:
    stmt = (
        select(Drug)
        .where(Drug.slug == slug)
        .options(selectinload(Drug.drug_class), selectinload(Drug.sections), selectinload(Drug.dosage))
    )
    drug = (await session.execute(stmt)).scalar_one_or_none()
    return drug_to_detail(drug) if drug else None


async def get_stats(session: AsyncSession) -> dict:
    drugs = (await session.execute(select(func.count(Drug.id)))).scalar_one()
    classes = (await session.execute(select(func.count(DrugClass.id)))).scalar_one()
    rx = (await session.execute(select(func.count(Drug.id)).where(Drug.rx.is_(True)))).scalar_one()
    makers = (
        await session.execute(select(func.count(func.distinct(Drug.manufacturer))).where(Drug.manufacturer != ""))
    ).scalar_one()
    meta = {}
    if SEED_PATH.exists():
        meta = json.loads(SEED_PATH.read_text(encoding="utf-8")).get("meta", {})
    return {
        "drugs": drugs,
        "classes": classes,
        "rx_drugs": rx,
        "manufacturers": makers,
        "disclaimer": meta.get("disclaimer", ""),
    }


async def toggle_favorite(session: AsyncSession, device_id: str, drug_slug: str) -> dict:
    existing = (
        await session.execute(
            select(Favorite).where(Favorite.device_id == device_id, Favorite.drug_slug == drug_slug)
        )
    ).scalar_one_or_none()
    if existing:
        await session.delete(existing)
        await session.commit()
        return {"drug_slug": drug_slug, "favorite": False}
    session.add(Favorite(device_id=device_id, drug_slug=drug_slug))
    await session.commit()
    return {"drug_slug": drug_slug, "favorite": True}


async def list_favorites(session: AsyncSession, device_id: str) -> list[dict]:
    slugs = (
        await session.execute(select(Favorite.drug_slug).where(Favorite.device_id == device_id))
    ).scalars().all()
    if not slugs:
        return []
    stmt = (
        select(Drug)
        .where(Drug.slug.in_(slugs))
        .options(selectinload(Drug.drug_class), selectinload(Drug.sections), selectinload(Drug.dosage))
    )
    drugs = (await session.execute(stmt)).scalars().unique().all()
    return [drug_to_dict(d) for d in drugs]


async def seed_from_json(session: AsyncSession, path: Path | None = None, reset: bool = False) -> dict:
    """Idempotent seed of the demo catalog from data/drugs_seed.json."""
    path = path or SEED_PATH
    payload = json.loads(path.read_text(encoding="utf-8"))

    if reset:
        for model in (DrugDosage, DrugSection, Drug, DrugClass):
            await session.execute(model.__table__.delete())
        await session.commit()

    created_classes = created_drugs = updated_drugs = 0

    for raw in payload.get("classes", []):
        existing = (
            await session.execute(select(DrugClass).where(DrugClass.code == raw["code"]))
        ).scalar_one_or_none()
        if existing:
            existing.name_ar = raw["name_ar"]
            existing.name_en = raw["name_en"]
            existing.icon = raw.get("icon", "pill")
        else:
            session.add(
                DrugClass(
                    code=raw["code"],
                    name_ar=raw["name_ar"],
                    name_en=raw["name_en"],
                    icon=raw.get("icon", "pill"),
                )
            )
            created_classes += 1
    await session.flush()

    for raw in payload.get("drugs", []):
        drug = (
            await session.execute(
                select(Drug)
                .where(Drug.slug == raw["slug"])
                .options(selectinload(Drug.sections), selectinload(Drug.dosage))
            )
        ).scalar_one_or_none()

        fields = {
            "brand_name_ar": raw["brand_name_ar"],
            "brand_name_en": raw["brand_name_en"],
            "generic_name_ar": raw["generic_name_ar"],
            "generic_name_en": raw["generic_name_en"],
            "class_code": raw["class_code"],
            "manufacturer": raw.get("manufacturer", ""),
            "country": raw.get("country", ""),
            "form": raw.get("form", ""),
            "strength": raw.get("strength", ""),
            "pack_size": raw.get("pack_size", ""),
            "price_yer": raw.get("price_yer"),
            "rx": bool(raw.get("rx", False)),
            "short_ar": raw.get("short_ar", ""),
            "warnings_ar": raw.get("warnings_ar", ""),
            "pregnancy_ar": raw.get("pregnancy_ar", ""),
            "storage_ar": raw.get("storage_ar", ""),
            "tags_csv": "|".join(raw.get("tags", [])),
        }

        if drug is None:
            drug = Drug(slug=raw["slug"], **fields)
            session.add(drug)
            await session.flush()
            created_drugs += 1
            sections: list[DrugSection] = []
            dosage: list[DrugDosage] = []
        else:
            for key, value in fields.items():
                setattr(drug, key, value)
            for row in list(drug.sections):
                await session.delete(row)
            for row in list(drug.dosage):
                await session.delete(row)
            await session.flush()
            drug.sections = []
            drug.dosage = []
            updated_drugs += 1
            sections = []
            dosage = []

        kind_map = {
            "indications": raw.get("indications_ar", []),
            "contraindications": raw.get("contraindications_ar", []),
            "side_effects": raw.get("side_effects_ar", []),
        }
        position = 0
        for kind, items in kind_map.items():
            for item in items:
                session.add(DrugSection(drug_id=drug.id, kind=kind, position=position, text_ar=item))
                position += 1

        for idx, row in enumerate(raw.get("dosage_ar", [])):
            session.add(
                DrugDosage(drug_id=drug.id, position=idx, group_ar=row["group"], text_ar=row["text"])
            )

    await session.commit()
    return {"classes_created": created_classes, "drugs_created": created_drugs, "drugs_updated": updated_drugs}
