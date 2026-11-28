#!/usr/bin/env python3
"""Export the catalog to a JSON snapshot for the offline Android build.

Reads the real database (seeding it first when empty) and writes
``web/src/data/catalog.json`` in the exact shape the API returns, so the
Android bundle can answer every catalog query without a network.

Usage:  python3 scripts/export_catalog.py
"""

from __future__ import annotations

import asyncio
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.core.database import SessionLocal, init_models  # noqa: E402
from app.services.catalog_service import (  # noqa: E402
    get_drug,
    list_classes,
    search_drugs,
    seed_from_json,
)

OUT = ROOT / "web" / "src" / "data" / "catalog.json"


async def main() -> None:
    await init_models()
    async with SessionLocal() as session:
        await seed_from_json(session)
        classes = await list_classes(session)
        result = await search_drugs(session, page=1, page_size=100, sort="name")
        drugs = []
        for item in result["items"]:
            full = await get_drug(session, item["slug"])
            if full:
                drugs.append(full)

    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "classes": classes,
        "drugs": drugs,
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=1), encoding="utf-8")
    size_kb = OUT.stat().st_size / 1024
    print(f"[aph] catalog snapshot → {OUT.relative_to(ROOT)} ({len(drugs)} drugs, {size_kb:.0f} KB)")


if __name__ == "__main__":
    asyncio.run(main())
