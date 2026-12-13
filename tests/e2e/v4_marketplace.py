"""Verify first-party commerce, account boundaries and the public Vue store on V4 Test only."""
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from pathlib import Path
from time import monotonic, sleep
from uuid import uuid4

import httpx
from playwright.sync_api import expect, sync_playwright

URL = os.environ.get("SOCIALONE_E2E_URL", "http://127.0.0.1:18015")
API = "/api/v1/"
ROOT = Path(__file__).resolve().parents[2]
ARTIFACTS = ROOT / "reports/private/v4-browser"


def post(client, path, body, csrf="", expected=200):
    if URL != 'http://127.0.0.1:18015' or not client.get(API + 'ready').json().get('fixtures'):
        raise RuntimeError('Write E2E requires the separate fixture-enabled rehearsal, never the development storefront')
    response = client.post(API + path, json=body, headers={"X-CSRF-Token": csrf})
    assert response.status_code == expected, (path, response.status_code, expected)
    return response.json()


def get(client, path, expected=200):
    response = client.get(API + path)
    assert response.status_code == expected, (path, response.status_code, expected)
    return response.json()


def register(client, email, password):
    user = post(client, "register", {"email": email, "name": "Marketplace synthetic", "password": password})["user"]
    post(client, "payment", {"amount": 5000, "channel": "demo-wallet", "request_id": str(uuid4())}, user["csrf"])
    return user["csrf"]


def notify(client, kind, reference):
    deadline = monotonic() + 40
    while monotonic() < deadline:
        match = next((item for item in get(client, "market/notifications")["items"]
                      if item["kind"] == kind and item["reference"] == reference), None)
        if match:
            return match
        sleep(1)
    raise AssertionError((kind, "outbox event was not delivered within 40 seconds"))


def browser_check(email, password, sku):
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("SOCIALONE_CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
            chromium_sandbox=True,
        )
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        checks = (
            ("", "เติมเกมและช้อป"), ("shop", "ร้านรหัสเกม"), ("news", "ข่าวสาร"),
            ("skins", "สกินและกิจกรรม"), ("help", "ช่วยเหลือ"),
            ("games", "เติมเกม"), ("services", "Social Media"),
        )
        for width, height in [(1440, 900), (768, 1024), (360, 800)]:
            page.set_viewport_size({"width": width, "height": height})
            for path, heading in checks:
                page.goto(URL + "/v4/" + path)
                expect(page.locator("main h1")).to_contain_text(heading)
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (path, width)
            page.goto(URL + "/v4/")
            page.screenshot(path=str(ARTIFACTS / f"marketplace-home-{width}.png"))
        axe_path = ROOT / "frontend/node_modules/axe-core/axe.min.js"
        page.evaluate(axe_path.read_text(encoding="utf-8"))
        violations = page.evaluate("""async () => {
            const result = await axe.run({runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa']});
            return result.violations.map(item => item.id);
        }""")
        assert violations == [], violations
        page.get_by_label("ค้นหา SocialOne").fill(sku)
        page.get_by_role("button", name="ค้นหา", exact=True).click()
        expect(page.get_by_role("heading", name="ผลการค้นหา · " + sku)).to_be_visible()
        expect(page.locator("ul").get_by_role("link", name="Synthetic Local Key", exact=False)).to_be_visible()
        page.goto(URL + '/v4/policies/cookies')
        page.get_by_label('จดจำภาษาและธีมในเบราว์เซอร์นี้').check()
        page.get_by_role('button', name='บันทึกการตั้งค่า', exact=True).click()
        expect(page.get_by_role('status')).to_have_text('บันทึกการตั้งค่าในเบราว์เซอร์แล้ว')
        page.get_by_role("button", name="โหมดมืด").click()
        page.reload()
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        page.get_by_role("link", name="เข้าสู่ระบบ").click()
        page.get_by_label("อีเมล").fill(email)
        page.get_by_label("รหัสผ่าน").fill(password)
        page.get_by_role("button", name="เข้าสู่ระบบ", exact=True).click()
        page.wait_for_url(URL + '/v4/th/dashboard')
        if page.viewport_size['width'] <= 640:
            page.get_by_role('button', name='เมนู', exact=True).click()
        expect(page.get_by_role('navigation', name='เมนูบัญชี', exact=True).get_by_role("link", name="สินค้าของฉัน")).to_be_visible()
        page.goto(URL + "/v4/shop?q=" + sku)
        page.get_by_role("button", name="เลือกรายการ").click()
        page.get_by_role("button", name="ซื้อด้วย TEST WALLET").click()
        page.get_by_role("link", name="เปิดรหัสในสินค้าของฉัน").click()
        expect(page.locator("main h1")).to_have_text("สินค้าของฉัน")
        page.get_by_role("button", name="แสดงรหัสที่ซื้อ").first.click()
        expect(page.locator(".delivery-code")).to_contain_text("SYNTH-")
        page.get_by_role("button", name="ซ่อนรหัส").click()
        expect(page.locator(".delivery-code")).to_have_count(0)
        assert not errors, errors
        browser.close()
    print("PASS Chrome guest 7 pages × 3 viewports, axe homepage, theme persistence and shop purchase/delivery", flush=True)


def main():
    if URL != "http://127.0.0.1:18015":
        raise SystemExit("Only the isolated loopback QA origin is permitted.")
    if os.environ.get("SOCIALONE_CONFIRM_MARKETPLACE_TEST") != "1":
        raise SystemExit("Select the isolated V4 Test deployment before running this write test.")
    suffix = uuid4().hex[:10]
    password = "Synthetic-" + uuid4().hex
    first_email, second_email = (f"market-{suffix}-{i}@example.test" for i in (1, 2))
    sku = "TEST-" + suffix.upper()
    game = "Synthetic Event " + suffix
    product = {"sku": sku, "name": "Synthetic Local Key " + suffix, "game": game, "category": "license",
               "description": "Local E2E fixture", "platform": "Local", "region": "Test", "warranty": "Fixture only",
               "resale_record": "SYNTHETIC TEST DATA", "price": 1499, "cost": 600, "state": "published", "featured": True}
    code = "SYNTH-" + uuid4().hex
    article = {"slug": "skin-" + suffix, "title": "Synthetic skin release", "summary": "Local content",
               "body": "Synthetic notice", "category": "skin", "game": game, "source_url": "https://example.test/skins",
               "verified": True}
    headers = {"Origin": URL}
    with (httpx.Client(base_url=URL, headers=headers, trust_env=False) as admin,
          httpx.Client(base_url=URL, headers=headers, trust_env=False) as first,
          httpx.Client(base_url=URL, headers=headers, trust_env=False) as second,
          httpx.Client(base_url=URL, headers=headers, trust_env=False) as guest):
        identity = post(admin, "login", {"email": "admin@local.test", "password": "LocalAdmin123!"})
        owner = identity["user"]["csrf"]
        one = register(first, first_email, password)
        two = register(second, second_email, password)
        post(first, "shop/staff/products", product, one, expected=403)
        pid = post(admin, "shop/staff/products", product, owner)["id"]
        stock = f"shop/staff/products/{pid}/stock"
        order_url = f"shop/products/{pid}/checkout"
        quote_url = f"shop/products/{pid}/checkout-quote"
        assert post(admin, stock, {"codes": [code]}, owner)["added"] == 1
        post(admin, stock, {"codes": ["SYNTH-" + uuid4().hex, code]}, owner, expected=409)
        row = next(row for row in get(guest, "shop/products")["products"] if row["id"] == pid)
        assert row["stock"] == 1 and "cost" not in row and "resale_record" not in row
        post(first, order_url, {"request_id": str(uuid4())}, expected=403)
        get(guest, quote_url, expected=401)
        post(first, order_url, {"expected_total": 1498, "request_id": str(uuid4())}, one, expected=422)
        order_keys = [str(uuid4()), str(uuid4())]
        quotes = [get(client, quote_url) for client in (first, second)]
        assert quotes[0] == quotes[1] and quotes[0]["price"] == 1499 and "cost" not in quotes[0]

        def buy(client, csrf, request_id, quote_hash):
            return client.post(API + order_url, json={"request_id": request_id, "quote_hash": quote_hash},
                               headers={"X-CSRF-Token": csrf})

        clients = [(first, one, order_keys[0], quotes[0]["quote_hash"]),
                   (second, two, order_keys[1], quotes[1]["quote_hash"])]
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(lambda args: buy(*args), clients))
        assert sorted(response.status_code for response in results) == [200, 409]
        winner_index = 0 if results[0].is_success else 1
        winner, winner_csrf, _, _ = clients[winner_index]
        loser = clients[1 - winner_index][0]
        assert results[1 - winner_index].json()["error"] == "สินค้าหมด"
        order_id = results[winner_index].json()["id"]
        assert buy(*clients[winner_index]).json()["id"] == order_id
        winning_wallet, losing_wallet = get(winner, "wallet"), get(loser, "wallet")
        assert winning_wallet["balance"] == sum(row["amount"] for row in winning_wallet["ledger"]) == 3501
        assert losing_wallet["balance"] == sum(row["amount"] for row in losing_wallet["ledger"]) == 5000
        delivery = f"shop/orders/{order_id}/delivery"
        assert get(winner, delivery)["code"] == code
        get(loser, delivery, expected=404)
        get(guest, delivery, expected=401)
        notice = notify(winner, "ORDER_COMPLETED", f"shop:{order_id}")
        assert notice["read_at"] is None
        post(winner, "market/notifications/read", {"event_id": notice["event_id"]}, winner_csrf)
        assert next(item for item in get(winner, "market/notifications")["items"]
                    if item["event_id"] == notice["event_id"])["read_at"]
        print("PASS staff RBAC, CSRF, rejected client price, duplicate stock rollback, concurrent sale, retry, ledger and delivery ownership", flush=True)

        post(first, "market/follows", {"game": game, "enabled": True}, one)
        post(admin, "market/staff/articles", {**article, "state": "draft"}, owner)
        get(guest, "market/articles/" + article["slug"], expected=404)
        future = (datetime.now(UTC) + timedelta(days=1)).isoformat()
        post(admin, "market/staff/articles", {**article, "state": "scheduled", "publish_at": future}, owner)
        get(guest, "market/articles/" + article["slug"], expected=404)
        post(admin, "market/staff/articles", {**article, "state": "published"}, owner)
        assert get(guest, "market/articles/" + article["slug"])["verified"]
        notify(first, "NEW_SKIN", article["slug"])
        assert not any(item["reference"] == article["slug"] for item in get(second, "market/notifications")["items"])
        unverified = {**article, "slug": "unverified-" + suffix, "state": "published", "verified": False}
        post(admin, "market/staff/articles", unverified, owner)
        ticket_id = post(first, "ticket", {"subject": "Synthetic support", "message": "Local support check"}, one)["id"]
        assert not any(ticket["id"] == ticket_id for ticket in get(second, "portal")["tickets"])
        get(first, "market/staff/tickets", expected=403)
        assert any(ticket["id"] == ticket_id for ticket in get(admin, "market/staff/tickets")["tickets"])
        post(admin, "admin/ticket", {"id": ticket_id, "reply": "Synthetic local answer"}, owner)
        notify(first, "SUPPORT_REPLY", f"ticket:{ticket_id}")
        assert not any(item["reference"] == unverified["slug"] for item in get(first, "market/notifications")["items"])
        print("PASS draft and future scheduling visibility, verified skin subscription, ticket isolation and reply notifications", flush=True)

        post(second, f"shop/products/{pid}/wishlist", {"enabled": True}, two)
        post(admin, stock, {"codes": ["SYNTH-" + uuid4().hex]}, owner)
        deadline = monotonic() + 40
        while monotonic() < deadline:
            if any(item["kind"] == "PRODUCT_RESTOCKED" and item["reference"].startswith(f"restock:{pid}:")
                   for item in get(second, "market/notifications")["items"]):
                break
            sleep(1)
        else:
            raise AssertionError("restock notice not delivered to wishlist subscriber")
        print("PASS wishlist restock notification", flush=True)
        browser_check(second_email, password, sku)
        post(admin, "shop/staff/products", {**product, "state": "archived"}, owner)
        post(admin, "market/staff/articles", {**article, "state": "archived"}, owner)
        post(admin, "market/staff/articles", {**unverified, "state": "archived"}, owner)


if __name__ == "__main__":
    main()

