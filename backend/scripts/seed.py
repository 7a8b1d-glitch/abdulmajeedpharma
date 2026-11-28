"""Seed or reset the catalog from data/drugs_seed.json.

Usage:
    python -m scripts.seed           # idempotent upsert
    python -m scripts.seed --reset   # wipe catalog tables first
"""

from __future__ import annotations

import argparse
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.database import SessionLocal, init_models  # noqa: E402
from app.services.catalog_service import seed_from_json  # noqa: E402


async def main(reset: bool) -> None:
    await init_models()
    async with SessionLocal() as session:
        result = await seed_from_json(session, reset=reset)
    print("Seed result:", result)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--reset", action="store_true")
    args = parser.parse_args()
    asyncio.run(main(args.reset))
