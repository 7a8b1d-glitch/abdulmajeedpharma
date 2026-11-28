"""Pharmaceutical catalog models.

Kept deliberately small and portable (SQLite for local dev, PostgreSQL in production).
Every table carries bilingual *_ar / *_en columns and a stable text slug so the
mobile/web clients never authenticate by database id.
"""

from __future__ import annotations

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin


class DrugClass(TimestampMixin, Base):
    __tablename__ = "drug_classes"

    code: Mapped[str] = mapped_column(String(60), unique=True, index=True)
    name_ar: Mapped[str] = mapped_column(String(160))
    name_en: Mapped[str] = mapped_column(String(160))
    icon: Mapped[str] = mapped_column(String(40), default="pill")

    drugs: Mapped[list["Drug"]] = relationship(back_populates="drug_class")


class Drug(TimestampMixin, Base):
    __tablename__ = "drugs"

    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    brand_name_ar: Mapped[str] = mapped_column(String(200), index=True)
    brand_name_en: Mapped[str] = mapped_column(String(200), index=True)
    generic_name_ar: Mapped[str] = mapped_column(String(200), index=True)
    generic_name_en: Mapped[str] = mapped_column(String(200), index=True)
    class_code: Mapped[str] = mapped_column(ForeignKey("drug_classes.code"), index=True)

    manufacturer: Mapped[str] = mapped_column(String(200), default="")
    country: Mapped[str] = mapped_column(String(120), default="")
    form: Mapped[str] = mapped_column(String(120), default="")
    strength: Mapped[str] = mapped_column(String(120), default="")
    pack_size: Mapped[str] = mapped_column(String(120), default="")
    price_yer: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rx: Mapped[bool] = mapped_column(Boolean, default=False)

    short_ar: Mapped[str] = mapped_column(Text, default="")
    warnings_ar: Mapped[str] = mapped_column(Text, default="")
    pregnancy_ar: Mapped[str] = mapped_column(Text, default="")
    storage_ar: Mapped[str] = mapped_column(Text, default="")
    tags_csv: Mapped[str] = mapped_column(Text, default="")

    drug_class: Mapped[DrugClass] = relationship(back_populates="drugs")
    sections: Mapped[list["DrugSection"]] = relationship(
        back_populates="drug", cascade="all, delete-orphan", order_by="DrugSection.position"
    )
    dosage: Mapped[list["DrugDosage"]] = relationship(
        back_populates="drug", cascade="all, delete-orphan", order_by="DrugDosage.position"
    )

    @property
    def tags(self) -> list[str]:
        return [t for t in self.tags_csv.split("|") if t]

    @property
    def indications_ar(self) -> list[str]:
        return self._section_items("indications")

    @property
    def contraindications_ar(self) -> list[str]:
        return self._section_items("contraindications")

    @property
    def side_effects_ar(self) -> list[str]:
        return self._section_items("side_effects")

    def _section_items(self, kind: str) -> list[str]:
        return [s.text_ar for s in self.sections if s.kind == kind]


class DrugSection(Base):
    """Bulleted clinical sections: indications / contraindications / side effects."""

    __tablename__ = "drug_sections"
    __table_args__ = (UniqueConstraint("drug_id", "kind", "position", name="uq_drug_section_pos"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    drug_id: Mapped[int] = mapped_column(ForeignKey("drugs.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(32), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    text_ar: Mapped[str] = mapped_column(Text)

    drug: Mapped[Drug] = relationship(back_populates="sections")


class DrugDosage(Base):
    """Dosage rows grouped by population (adults, children, ...)."""

    __tablename__ = "drug_dosage"
    __table_args__ = (UniqueConstraint("drug_id", "position", name="uq_drug_dosage_pos"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    drug_id: Mapped[int] = mapped_column(ForeignKey("drugs.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    group_ar: Mapped[str] = mapped_column(String(160))
    text_ar: Mapped[str] = mapped_column(Text)

    drug: Mapped[Drug] = relationship(back_populates="dosage")


class Favorite(Base):
    """Anonymous device favourites — kept server-side so users can sync later."""

    __tablename__ = "favorites"
    __table_args__ = (UniqueConstraint("device_id", "drug_slug", name="uq_favorite_device_drug"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    device_id: Mapped[str] = mapped_column(String(64), index=True)
    drug_slug: Mapped[str] = mapped_column(String(120), index=True)
