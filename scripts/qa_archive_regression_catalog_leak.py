"""Archive one explicitly identified synthetic QA catalog leak.

Run only from qa-local.ps1 after its 18015 writer mutex and file lock are held.
The script intentionally refuses any database/runtime other than rehearsal QA.
"""
from __future__ import annotations

import json
import os
from http.cookiejar import CookieJar
from urllib.error import HTTPError
from urllib.parse import urlparse
from urllib.request import HTTPCookieProcessor, Request, build_opener

from sqlalchemy import create_engine, text


EXPECTED_ID = 8411
EXPECTED_SKU = "QA-AA654AD8A431"
EXPECTED_NAME = "Synthetic regression product"
BASE_URL = "http://127.0.0.1:18015"


def require(condition: bool, message: str) -> None:
    if not condition:
        raise SystemExit(message)


def main() -> None:
    require(os.getenv("SOCIALONE_REHEARSAL") == "1", "Refusing: rehearsal flag missing.")
    require(os.getenv("SOCIALONE_FIXTURES") == "1", "Refusing: fixture flag missing.")
    require(os.getenv("SOCIAL_API_ENABLED") == "0", "Refusing: provider API must be disabled.")
    require(os.getenv("SOCIALONE_24TERM_ENABLED") == "0", "Refusing: 24term must be disabled.")
    require(os.getenv("SOCIALONE_HTTP_PORT") == "18015", "Refusing: QA port mismatch.")
    require(os.getenv("PAYMENT_ENABLED", "0") == "0", "Refusing: payments must be disabled.")
    db_url = os.getenv("SOCIALONE_DATABASE_URL", "")
    parsed = urlparse(db_url)
    require(parsed.hostname == "127.0.0.1" and parsed.port == 55433
            and parsed.path == "/socialone_r2_rehearsal",
            "Refusing: database is not the isolated QA rehearsal.")
    require(bool(os.getenv("SOCIALONE_SHOP_KEY")), "Refusing: QA shop key is unavailable.")

    engine = create_engine(db_url, pool_pre_ping=True)
    with engine.connect() as conn:
        row = conn.execute(text("""
            SELECT id, sku, name, price, cost, state, featured, content_origin,
                   category, game, description, platform, region, warranty,
                   resale_record, publication_verified,
                   (SELECT count(*) FROM shop_inventory i WHERE i.product_id=p.id) AS inventory_count,
                   (SELECT count(*) FROM shop_orders o WHERE o.product_id=p.id) AS order_count
            FROM shop_products p WHERE id=:id
        """), {"id": EXPECTED_ID}).mappings().one_or_none()
        require(row is not None, "Refusing: expected QA product no longer exists.")
        require(row["sku"] == EXPECTED_SKU and row["name"] == EXPECTED_NAME,
                "Refusing: QA product identity changed.")
        require(row["sku"].startswith("QA-") and row["content_origin"] in {"test", "admin"}
                and row["state"] == "published"
                and row["price"] == 1500 and row["featured"] is True,
                "Refusing: product is not the known leaked synthetic fixture.")
        require(row["inventory_count"] == 0 and row["order_count"] == 0,
                "Refusing: QA product has inventory or order history.")
        product = {key: row[key] for key in (
            "sku", "name", "game", "category", "description", "platform", "region",
            "warranty", "resale_record", "price", "cost", "publication_verified",
        )}
    engine.dispose()

    opener = build_opener(HTTPCookieProcessor(CookieJar()))

    def request_json(path: str, method: str = "GET", payload=None, csrf: str | None = None):
        headers = {"Accept": "application/json", "Origin": BASE_URL}
        data = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(payload).encode()
        if csrf:
            headers["X-CSRF-Token"] = csrf
        req = Request(BASE_URL + path, data=data, headers=headers, method=method)
        try:
            with opener.open(req, timeout=8) as response:
                return json.loads(response.read()), response.status
        except HTTPError as exc:
            raise SystemExit(f"QA API refused archival (HTTP {exc.code}).") from None

    login, status = request_json("/api/v1/login", "POST", {
        "email": "admin@local.test", "password": "LocalAdmin123!",
    })
    require(status == 200 and login.get("user", {}).get("csrf"),
            "Refusing: QA admin login was not confirmed.")
    csrf = login["user"]["csrf"]
    staff, status = request_json(f"/api/v1/shop/staff/products?product_id={EXPECTED_ID}")
    products = staff.get("products", [])
    require(status == 200 and len(products) == 1 and products[0].get("sku") == EXPECTED_SKU,
            "Refusing: staff API does not return the exact QA product.")
    product.update({"state": "archived", "featured": False})
    result, status = request_json("/api/v1/shop/staff/products", "POST", product, csrf)
    require(status == 200 and result.get("id") == EXPECTED_ID,
            "Archival was not confirmed against the expected product ID.")
    public, status = request_json("/api/v1/shop/products")
    require(status == 200, "Could not verify QA public catalog afterward.")
    leaked = [item for item in public.get("products", []) if item.get("sku") == EXPECTED_SKU]
    require(not leaked, "Archived fixture still appears in the QA public catalog.")
    print("QA fixture archived: exact synthetic item ID 8411; zero inventory/orders; absent from public catalog.")


if __name__ == "__main__":
    main()
