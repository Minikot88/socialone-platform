"""Capture SocialOne UI evidence, exercising the Provider only via a fixture."""
from contextlib import ExitStack
import json
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from unittest.mock import patch

from playwright.sync_api import expect, sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
from browser_e2e import session_page
from browser_smoke import DEVICES, click, open_menu

CUSTOMER = [
    ('dashboard','ภาพรวม'),('order','สั่งซื้อใหม่'),('bulk','สั่งซื้อหลายลิงก์'),('services','รายการบริการ'),
    ('orders','ประวัติการสั่งซื้อ'),('wallet','เติมเครดิตและประวัติ'),('payments','ประวัติการเติมเงิน'),
    ('refunds','ประวัติการคืนเครดิต'),('refills','ประวัติการขอเติมยอด'),('membership','สมาชิกและกิจกรรม'),
    ('support','ศูนย์ช่วยเหลือ'),('api-docs','API Documentation'),
]
ADMIN = [
    ('dashboard','ภาพรวม'),('catalog','จัดการบริการ'),('orders','จัดการคำสั่งซื้อ'),('provider','Provider API'),
    ('users','จัดการผู้ใช้'),('finance','การเงินและราคา'),('system','จัดการระบบ'),('roles','สิทธิ์ผู้ดูแล'),
]


class ReadOnlyFixture:
    def open(self, request, timeout):
        from contextlib import closing
        from io import BytesIO
        from urllib.parse import parse_qs
        action=parse_qs(request.data.decode())['action'][0]
        assert request.full_url==server.PROVIDER_URL
        values={
            'balance': {'balance':'37.01234567','currency':'USD'},
            'services': [{'service':9001,'name':'Fixture catalog service','category':'Fixture category',
                          'rate':'0.00012345','currency':'USD','min':5,'max':200,'refill':False,'cancel':False}],
        }
        assert action in values
        return closing(BytesIO(json.dumps(values[action]).encode()))


def check_provider(owner):
    open_menu(owner,'Provider API')
    click(owner,'อ่านบริการเข้า Draft')
    expect(owner.get_by_text('#9001 Fixture catalog service · pending',exact=True)).to_be_visible()
    click(owner,'อ่านยอดเครดิต')
    expect(owner.get_by_text('37.01234567 USD',exact=True)).to_be_visible()
    expect(owner.get_by_text('DISABLED · วงเงินจริง 0',exact=False).first).to_be_visible()
    assert owner.evaluate("document.body.textContent.includes('browser-fixture-key')") is False
    print('PASS read-only Provider fixture Sync and balance with Live order disabled',flush=True)


def capture(browser,url,folder):
    errors=[]
    buyer=session_page(browser,url,errors)
    owner=session_page(browser,url,errors)
    click(buyer,'Demo ลูกค้า')
    expect(buyer.locator('.metric')).to_have_count(6)
    click(owner,'Demo Admin')
    expect(owner.locator('#system-health')).to_contain_text('ok')
    check_provider(owner)
    open_menu(buyer,'รายการบริการ')
    click(buyer,'Digital')
    expect(buyer.get_by_role('button',name='Digital',exact=True)).to_have_attribute('aria-pressed','true')
    theme=buyer.get_by_role('button',name='โหมดมืด')
    theme.click()
    expect(theme).to_have_attribute('aria-pressed','true')
    theme.click()
    expect(theme).to_have_attribute('aria-pressed','false')
    folder.mkdir(parents=True,exist_ok=True)
    for width,height in DEVICES:
        buyer.set_viewport_size({'width':width,'height':height})
        owner.set_viewport_size({'width':width,'height':height})
        for page,role,items in ((buyer,'customer',CUSTOMER),(owner,'admin',ADMIN)):
            for name,menu in items:
                open_menu(page,menu)
                expect(page.locator('main h1')).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(
                    width,height,role,name,page.evaluate('''() => Array.from(document.querySelectorAll('main *'))
                        .filter(e=>e.getBoundingClientRect().right>innerWidth+1 && !e.closest('.table-wrap'))
                        .slice(0,6).map(e=>[e.tagName,e.className,Math.round(e.getBoundingClientRect().right)])'''))
                if (width,height)==(1440,900) or (role,name)==('customer','order'):
                    total=page.locator('[data-order-total]')
                    if total.count():
                        expect(total).not_to_contain_text('กำลังตรวจราคา')
                    page.screenshot(path=str(folder/f'{role}-{name}-{width}x{height}.png'),animations='disabled',
                                    full_page=(role,name,width)==('customer','dashboard',1440))
        print(f'PASS 20 SocialOne views at {width}x{height}',flush=True)
    assert not errors,errors
    print('PASS platform tiles, theme and restricted browser requests',flush=True)


def main():
    with ExitStack() as stack:
        tmp=stack.enter_context(TemporaryDirectory())
        pw=stack.enter_context(sync_playwright())
        stack.enter_context(patch.dict(os.environ,{'SOCIALONE_DEMO':'1','SOCIAL_API_ENABLED':'1','SOCIAL_API_KEY':'browser-fixture-key'}))
        stack.enter_context(patch('server.build_opener',return_value=ReadOnlyFixture()))
        server.DB=Path(tmp)/'screens.sqlite3'
        server.init()
        local=stack.enter_context(server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler))
        server.PORT=local.server_port
        run=Thread(target=local.serve_forever,daemon=True)
        run.start()
        browser=pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',chromium_sandbox=True)
        try:
            capture(browser,f'http://127.0.0.1:{server.PORT}/',
                    Path(__file__).resolve().parents[1]/'data'/'reference-ui-screenshots')
        finally:
            browser.close()
            local.shutdown()
            run.join()


if __name__=='__main__':
    main()

