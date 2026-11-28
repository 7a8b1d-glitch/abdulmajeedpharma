"""Public response schemas (Pydantic v2)."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class DrugClassOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    name_ar: str
    name_en: str
    icon: str
    drug_count: int = 0


class DosageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    group_ar: str = Field(alias="group_ar")
    text_ar: str


class DrugSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    slug: str
    brand_name_ar: str
    brand_name_en: str
    generic_name_ar: str
    generic_name_en: str
    class_code: str
    class_name_ar: str = ""
    manufacturer: str
    country: str
    form: str
    strength: str
    pack_size: str
    price_yer: int | None = None
    rx: bool
    short_ar: str
    tags: list[str] = Field(default_factory=list)


class DrugDetail(DrugSummary):
    indications_ar: list[str] = Field(default_factory=list)
    contraindications_ar: list[str] = Field(default_factory=list)
    side_effects_ar: list[str] = Field(default_factory=list)
    dosage_ar: list[dict[str, str]] = Field(default_factory=list)
    warnings_ar: str = ""
    pregnancy_ar: str = ""
    storage_ar: str = ""


class SearchResult(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[DrugSummary]


class ClassFacet(BaseModel):
    code: str
    name_ar: str
    count: int


class Stats(BaseModel):
    drugs: int
    classes: int
    rx_drugs: int
    manufacturers: int
    disclaimer: str = ""


class FavoriteIn(BaseModel):
    device_id: str = Field(min_length=4, max_length=64)
    drug_slug: str = Field(min_length=1, max_length=120)
