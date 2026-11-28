#!/usr/bin/env python3
"""Copy the built APK to the two places that serve it.

* ``web/public/download/`` — shipped with the web app so the Settings screen and
  landing page can offer a direct download from the site.
* ``backend/webapp/download/`` — already served by FastAPI at /download/<file>.

Usage:  python3 scripts/publish_apk.py [--apk PATH]
"""

from __future__ import annotations

import argparse
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_APK = ROOT / "android" / "build" / "APH-1.0.0.apk"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apk", default=str(DEFAULT_APK))
    args = parser.parse_args()

    apk = Path(args.apk)
    if not apk.exists():
        raise SystemExit(f"[aph] APK not found: {apk} — run the build first")

    targets = [
        ROOT / "web" / "public" / "download" / apk.name,
        ROOT / "backend" / "webapp" / "download" / apk.name,
    ]
    for target in targets:
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(apk, target)
        print(f"[aph] published → {target.relative_to(ROOT)} ({target.stat().st_size / 1048576:.2f} MB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
