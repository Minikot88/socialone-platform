"""Exercise the FastAPI compatibility UI and Vue over local PostgreSQL."""
import os
import sys
from pathlib import Path
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ARTIFACTS = ROOT / "reports" / "private" / "v4-browser"
sys.path.insert(0, str(ROOT / "tests"))
from browser_e2e import (  # noqa: E402
    DEVICES,
    click,
    customer_journey,
    responsive,
    session_page,
    staff_journey,
    workflow,
)

URL = f"http://127.0.0.1:{os.environ.get('SOCIALONE_HTTP_PORT', '18015')}/"


def check_accessibility(page, name):
    script = ROOT / "frontend" / "node_modules" / "axe-core" / "axe.min.js"
    page.evaluate(script.read_text(encoding="utf-8"))
    violations = page.evaluate("""async () => {
        const result = await axe.run({runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']});
        return result.violations.map(item => ({id:item.id, impact:item.impact}));
    }""")
    assert violations == [], (name, violations)
    print(f"PASS axe WCAG A/AA rules: {name}", flush=True)


def vue_journey(chrome, owner):
    code = "V4-" + uuid4().hex[:10]
    game_name = "Local rehearsal game " + code
    result = owner.evaluate("""async ({code, gameName}) => {
        const {user} = await (await fetch('/api/me')).json();
        async function post(path, body) {
            const response = await fetch('/api/' + path, {method:'POST',headers:{
                'Content-Type':'application/json','X-CSRF-Token':user.csrf
            },body:JSON.stringify(body)});
            if (!response.ok) throw Error(path + ': ' + response.status);
            return response.json();
        }
        const catalog = await post('admin/game-fixture',{
            code,external_id:'003',game_name:gameName,
            name:'Local rehearsal pack',description:'Synthetic game',cost:'10.00'
        });
        const id = catalog.id;
        await post('admin/game-price',{id,mode:'fixed',amount:1500,confirmed:true});
        await post('admin/game-publish',{id,publish:1,note:'Synthetic test fixture'});
        return id;
    }""", {"code": code, "gameName": game_name})
    assert result
    errors = []
    page = session_page(chrome, URL, errors)
    page.goto(URL + "v4/login")
    expect(page.get_by_role("heading", name="เข้าสู่ระบบ", exact=True)).to_be_visible()
    check_accessibility(page, "Vue login")
    page.get_by_label("อีเมล").fill("demo@local.test")
    page.get_by_label("รหัสผ่าน").fill("LocalDemo123!")
    page.get_by_role("button", name="เข้าสู่ระบบ").click()
    topup_status = page.evaluate("""async () => {
        const login = await fetch('/api/v1/login', {method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({email:'demo@local.test',password:'LocalDemo123!'})});
        const identity = await login.json();
        if (!login.ok || !identity.user) return login.status;
        const response = await fetch('/api/v1/topup', {method:'POST',headers:{
            'Content-Type':'application/json','X-CSRF-Token':identity.user.csrf
        },body:JSON.stringify({amount:100000,request_id:'v4-e2e-topup-'+crypto.randomUUID()})});
        return response.status;
    }""")
    assert topup_status == 200, f"synthetic Test Wallet top-up failed: {topup_status}"
    page.reload()
    expect(page.get_by_role("link", name="เติมเกม", exact=True)).to_be_visible()
    page.get_by_role("link", name="เติมเกม", exact=True).click()
    page.get_by_role("button", name="เลือก " + game_name, exact=True).click()
    page.get_by_label("UID ผู้เล่น").fill("000012")
    page.get_by_role("button", name="ตรวจสอบรายการ").click()
    expect(page.get_by_text("UID 000012", exact=False)).to_be_visible()
    check_accessibility(page, "Vue checkout review")
    page.get_by_role("button", name="ยืนยันด้วย TEST WALLET").click()
    expect(page.get_by_text("บันทึกรายการเติมเกมจำลอง", exact=False)).to_be_visible()
    page.get_by_role("link", name="ดูประวัติ").click()
    receipt = page.get_by_role("article").filter(has_text=game_name)
    expect(receipt.get_by_text("UID 000012", exact=False)).to_be_visible()
    check_accessibility(page, "Vue game history")
    page.get_by_role("link", name="Social Media", exact=True).click()
    expect(page.get_by_role("heading", name="บริการดิจิทัล", exact=True)).to_be_visible()
    service_card = page.locator("article.surface").filter(has=page.get_by_role("button", name="ตรวจราคาและสั่งแบบจำลอง")).first
    expect(service_card).to_be_visible()
    service_card.get_by_role("button", name="ตรวจราคาและสั่งแบบจำลอง").click()
    expect(page.get_by_role("heading", name="ยืนยันคำสั่งจำลอง", exact=False)).to_be_visible()
    expect(page.get_by_text("ยอดยืนยัน", exact=False)).to_be_visible()
    page.get_by_label("URL เป้าหมาย").fill("https://example.test/local-vue-checkout")
    check_accessibility(page, "Vue digital-service checkout review")
    page.get_by_role("button", name="ยืนยันและใช้ TEST WALLET").click()
    expect(page.get_by_role("status").filter(has_text="ไม่ได้ส่งคำสั่งไปยังผู้ให้บริการ")).to_be_visible()
    page.get_by_role("link", name="ดูประวัติบริการ").click()
    expect(page.get_by_role("heading", name="ประวัติบริการ", exact=True)).to_be_visible()
    service_receipt = page.get_by_role("article").filter(has_text="https://example.test/local-vue-checkout")
    expect(service_receipt.first).to_be_visible()
    check_accessibility(page, "Vue digital-service order history")
    for width, height in DEVICES:
        page.set_viewport_size({"width": width, "height": height})
        pages = {"services": "บริการดิจิทัล", "games": "เติมเกม", "game-history": "ประวัติเติมเกม",
                 "orders": "ประวัติบริการ", "wallet": "กระเป๋าเครดิต"}
        for path, label in pages.items():
            page.goto(URL + "v4/" + path)
            expect(page.get_by_role("heading", name=label, exact=True)).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, height, label)
        print(f"PASS 5 Vue customer pages without overflow in {width}x{height}", flush=True)
    check_accessibility(page, "Vue wallet at 360px")
    reconciliation = page.evaluate("""async () => {
        const wallet = await (await fetch('/api/v1/wallet')).json();
        return {balance: wallet.balance, ledger: wallet.ledger.reduce((sum, item) => sum + item.amount, 0)};
    }""")
    assert reconciliation["balance"] == reconciliation["ledger"], reconciliation
    print("PASS V4 PostgreSQL Test Wallet balance equals its ledger", flush=True)
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=str(ARTIFACTS / "vue-wallet-360.png"), animations="disabled")
    assert not errors, errors
    print("PASS Vue login, game and digital-service mock checkout, test wallet and both order histories", flush=True)


def vue_admin_journey(chrome):
    errors = []
    page = session_page(chrome, URL, errors)
    page.goto(URL + "v4/login")
    page.get_by_label("อีเมล").fill("admin@local.test")
    page.get_by_label("รหัสผ่าน").fill("LocalAdmin123!")
    page.get_by_role("button", name="เข้าสู่ระบบ").click()
    page.get_by_role("link", name="จัดการระบบ", exact=True).click()
    expect(page.get_by_role("heading", name="จัดการระบบ", exact=True)).to_be_visible()
    expect(page.get_by_text("เปิดเครื่องมือจัดการที่เหลือและสิทธิ์ผู้ใช้")).to_be_visible()
    check_accessibility(page, "Vue Admin summary")
    assert not errors, errors
    print("PASS Vue Admin login, RBAC summary route and legacy-management link", flush=True)


def main():
    import httpx
    if URL != 'http://127.0.0.1:18015/' or not httpx.get(URL + 'api/v1/ready').json().get('fixtures'):
        raise RuntimeError('Write E2E requires isolated fixture rehearsal')
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(
            executable_path=r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            chromium_sandbox=True,
        )
        try:
            errors = []
            owner = session_page(chrome, URL, errors)
            if "--vue-only" in sys.argv:
                click(owner, "Demo Admin")
                expect(owner.locator("main h1")).to_be_visible()
            else:
                buyer = session_page(chrome, URL, errors)
                customer_journey(buyer)
                workflow(owner, buyer)
                staff_journey(owner, buyer, URL)
                responsive(buyer, owner)
            assert not errors, errors
            vue_journey(chrome, owner)
            vue_admin_journey(chrome)
        finally:
            chrome.close()


if __name__ == "__main__":
    main()
