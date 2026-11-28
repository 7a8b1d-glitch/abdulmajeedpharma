"""API tests — catalog search, detail, favourites and admin protection."""

from __future__ import annotations

import os
import tempfile
from pathlib import Path

import pytest

TMP_DB = Path(tempfile.mkdtemp()) / "test.sqlite3"
os.environ["SQLITE_PATH"] = str(TMP_DB)
os.environ["DATABASE_URL"] = ""
os.environ["JWT_SECRET"] = "test-secret-for-unit-tests"

from httpx import ASGITransport, AsyncClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
async def client():
    async with app.router.lifespan_context(app):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            yield ac


async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


async def test_classes_are_seeded(client):
    resp = await client.get("/api/v1/classes")
    assert resp.status_code == 200
    classes = resp.json()
    assert len(classes) == 10
    codes = {c["code"] for c in classes}
    assert {"analgesic", "antibiotic", "antidiabetic"} <= codes
    assert sum(c["drug_count"] for c in classes) == 15


async def test_search_arabic(client):
    resp = await client.get("/api/v1/drugs", params={"q": "بنادول"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] == 1
    assert data["items"][0]["slug"] == "panadol-500"


async def test_search_english_and_filter_class(client):
    resp = await client.get("/api/v1/drugs", params={"q": "amox", "class": "antibiotic"})
    data = resp.json()
    # "amox" matches both Amoxil and Augmentin (amoxicillin is their shared ingredient)
    assert data["total"] == 2
    assert {item["slug"] for item in data["items"]} == {"amoxil-500", "augmentin-625"}

    resp = await client.get("/api/v1/drugs", params={"class": "antibiotic"})
    assert resp.json()["total"] == 3


async def test_search_by_tag_and_rx_filter(client):
    data = (await client.get("/api/v1/drugs", params={"q": "صداع"})).json()
    assert data["total"] >= 1

    data = (await client.get("/api/v1/drugs", params={"rx": "true", "pageSize": 50})).json()
    assert all(item["rx"] for item in data["items"])
    assert data["total"] == 7


async def test_pagination_bounds(client):
    data = (await client.get("/api/v1/drugs", params={"pageSize": 5, "page": 2})).json()
    assert len(data["items"]) == 5
    assert data["page"] == 2

    bad = await client.get("/api/v1/drugs", params={"pageSize": 500})
    assert bad.status_code == 422


async def test_drug_detail(client):
    resp = await client.get("/api/v1/drugs/panadol-500")
    assert resp.status_code == 200
    drug = resp.json()
    assert drug["generic_name_en"].startswith("Paracetamol")
    assert len(drug["indications_ar"]) == 4
    assert drug["dosage_ar"][0]["group"].startswith("البالغون")
    assert drug["rx"] is False

    missing = await client.get("/api/v1/drugs/does-not-exist")
    assert missing.status_code == 404


async def test_alternatives(client):
    resp = await client.get("/api/v1/alternatives", params={"slug": "panadol-500"})
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


async def test_favorites_flow(client):
    body = {"device_id": "test-device-1", "drug_slug": "panadol-500"}
    added = (await client.post("/api/v1/favorites", json=body)).json()
    assert added["favorite"] is True

    listing = (await client.get("/api/v1/favorites", params={"deviceId": "test-device-1"})).json()
    assert [d["slug"] for d in listing] == ["panadol-500"]

    removed = (await client.post("/api/v1/favorites", json=body)).json()
    assert removed["favorite"] is False
    assert (await client.get("/api/v1/favorites", params={"deviceId": "test-device-1"})).json() == []


async def test_admin_requires_token(client):
    resp = await client.get("/api/v1/admin/dashboard")
    assert resp.status_code == 401


async def test_admin_login_and_dashboard(client):
    bad = await client.post("/api/v1/admin/login", json={"username": "admin", "password": "wrong"})
    assert bad.status_code == 401

    ok = await client.post("/api/v1/admin/login", json={"username": "admin", "password": "aph-admin-demo"})
    assert ok.status_code == 200
    token = ok.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    dash = await client.get("/api/v1/admin/dashboard", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["drugs"] == 15

    invalid = await client.get("/api/v1/admin/dashboard", headers={"Authorization": "Bearer nope"})
    assert invalid.status_code == 401


async def test_admin_patch_drug(client):
    token = (
        await client.post("/api/v1/admin/login", json={"username": "admin", "password": "aph-admin-demo"})
    ).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    resp = await client.patch("/api/v1/admin/drugs/panadol-500", json={"price_yer": 1350}, headers=headers)
    assert resp.status_code == 200
    drug = (await client.get("/api/v1/drugs/panadol-500")).json()
    assert drug["price_yer"] == 1350

    too_big = await client.patch("/api/v1/admin/drugs/panadol-500", json={"price_yer": 99_999_999}, headers=headers)
    assert too_big.status_code == 422


async def test_stats(client):
    stats = (await client.get("/api/v1/stats")).json()
    assert stats["drugs"] == 15
    assert stats["classes"] == 10
    assert stats["rx_drugs"] == 7
    assert "لا تُستخدم للتشخيص" in stats["disclaimer"]


async def test_seed_is_idempotent(client):
    from app.core.database import SessionLocal
    from app.services.catalog_service import seed_from_json

    async with SessionLocal() as session:
        result = await seed_from_json(session)
    assert result["drugs_created"] == 0
    assert result["classes_created"] == 0


async def test_apk_download_route(client):
    """The signed APK must be served with the Android MIME type."""
    resp = await client.get("/download/APH-1.0.0.apk")
    if resp.status_code == 404:
        pytest.skip("APK not published in this environment")
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "application/vnd.android.package-archive"
    assert len(resp.content) > 100_000
    assert resp.content[:2] == b"PK"  # APKs are ZIP archives


async def test_apk_download_rejects_non_apk(client):
    assert (await client.get("/download/secrets.txt")).status_code == 404
    assert (await client.get("/download/catalog.json")).status_code == 404


async def test_static_serving_is_confined_to_build_dir(client):
    """Encoded traversal must never escape the web build directory."""
    for path in (
        "/..%2Fapp%2Fmain.py",
        "/%2e%2e%2fapp%2fmain.py",
        "/..%2F..%2FREADME.md",
    ):
        resp = await client.get(path)
        body = resp.text
        assert "from fastapi" not in body
        assert "Abdulmajeedpharma (APH)" not in body
