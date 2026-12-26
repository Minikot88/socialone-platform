"""Focused order-form evidence with synthetic catalog data on loopback."""
from contextlib import ExitStack
from pathlib import Path
import os
from tempfile import TemporaryDirectory
from threading import Thread
from unittest.mock import patch

from playwright.sync_api import expect, sync_playwright
from browser_reference import capture, ReadOnlyFixture, server
from browser_e2e import session_page
from browser_smoke import click, open_menu


def seed():
    fixture=[
        ('TikTok','Content review','Video Content Checklist','Local test consultation only',200,500,5,20),
        *[('Traffic','Analytics','Analytics check '+str(index),'Local analytics review only',100,300,1,20)
          for index in range(1,24)],
    ]
    with server.db() as c:
        c.executemany("""INSERT INTO services(platform,category,name,description,cost,price,minimum,maximum)
                       VALUES(?,?,?,?,?,?,?,?)""",fixture)


def order_form(browser,url,screenshots):
    errors=[]
    page=session_page(browser,url,errors)
    screenshots.mkdir(parents=True,exist_ok=True)
    expect(page.get_by_role('button',name='Demo ลูกค้า')).to_be_visible()
    page.screenshot(path=str(screenshots/'login-1280x720.png'),animations='disabled')
    click(page,'ยังไม่มีบัญชี? สมัครสมาชิก')
    expect(page.get_by_role('button',name='สมัครสมาชิก',exact=True)).to_be_visible()
    page.screenshot(path=str(screenshots/'register-1280x720.png'),animations='disabled')
    click(page,'มีบัญชีแล้ว? เข้าสู่ระบบ')
    click(page,'Demo ลูกค้า')
    click(page,'Demo Customer')
    expect(page.get_by_label('ชื่อ',exact=True)).to_have_value('Demo Customer')
    page.screenshot(path=str(screenshots/'profile-1280x720.png'),animations='disabled')
    open_menu(page,'สั่งซื้อใหม่')
    group=page.get_by_role('group',name='ตัวกรองแพลตฟอร์ม')
    names=group.locator('button span:last-child').all_text_contents()
    assert names==['ทั้งหมด','แอปฟ้า','TikTok','แอปชมพู','YouTube','Twitter','Shopee','Twitch','Kick','Traffic','อื่น ๆ'],names
    click(page,'แอปฟ้า')
    expect(page.locator('[data-order-total]')).to_have_text('เลือกบริการเพื่อดูตัวอย่าง')
    expect(page.get_by_label('บริการ',exact=True)).to_be_disabled()
    expect(page.get_by_role('button',name='ตรวจสอบและยืนยัน')).to_be_disabled()
    screenshots.mkdir(parents=True,exist_ok=True)
    page.screenshot(path=str(screenshots/'order-empty-1280x720.png'),animations='disabled')
    click(page,'TikTok')
    expect(group.get_by_role('button',name='TikTok')).to_have_attribute('aria-pressed','true')
    expect(page.get_by_label('หมวดหมู่',exact=True).locator('option')).to_have_count(2)
    page.get_by_label('หมวดหมู่',exact=True).select_option('Content review')
    expect(page.get_by_label('บริการ',exact=True).locator('option')).to_contain_text('Video Content Checklist')
    expect(page.locator('#service-description')).to_contain_text('5–20')
    quantity=page.get_by_label('จำนวนต่อลิงก์',exact=True)
    expect(quantity).to_have_value('5')
    url_input=page.get_by_label('URL',exact=True)
    url_input.fill('https://fixture-user@example.test/video')
    expect(page.locator('[data-order-total]')).to_contain_text('กรอก URL')
    expect(page.get_by_role('button',name='ตรวจสอบและยืนยัน')).to_be_disabled()
    url_input.fill('https://example.test/video')
    quantity.fill('4')
    expect(page.locator('[data-order-total]')).to_contain_text('จำนวนต้องอยู่ระหว่าง')
    quantity.fill('5')
    expect(page.locator('[data-order-total]')).to_contain_text('25.00')
    click(page,'ตรวจสอบและยืนยัน')
    modal=page.get_by_role('dialog',name='ยืนยันคำสั่งซื้อจำลอง')
    expect(modal).to_contain_text('https://example.test/video')
    expect(modal).to_contain_text('25.00')
    page.screenshot(path=str(screenshots/'order-confirm-1280x720.png'),animations='disabled')
    click(page,'กลับไปแก้ไข')
    expect(modal).to_have_count(0)
    expect(page.get_by_role('button',name='ตรวจสอบและยืนยัน')).to_be_focused()
    with server.db() as c:
        assert c.execute('SELECT count(*) FROM orders').fetchone()[0]==0
        assert c.execute("SELECT balance FROM users WHERE email='demo@local.test'").fetchone()[0]==25000
    click(page,'ตรวจสอบและยืนยัน')
    click(page,'ยืนยัน Mock Order')
    expect(page.locator('#order-results')).to_contain_text('Video Content Checklist')
    expect(page.locator('#order-results')).to_contain_text('25.00')
    with server.db() as c:
        assert tuple(c.execute('SELECT mode,quantity,total FROM orders').fetchone())==('TEST',5,2500)
        assert c.execute("SELECT balance FROM users WHERE email='demo@local.test'").fetchone()[0]==22500
        assert c.execute('SELECT count(*) FROM provider_balance_snapshots').fetchone()[0]==0
    print('PASS platform order, live preview, constraints, modal cancel/confirm and exact TEST WALLET debit',flush=True)
    open_menu(page,'รายการบริการ')
    click(page,'Traffic')
    expect(page.locator('#catalog-results tbody tr')).to_have_count(20)
    click(page,'ถัดไป')
    expect(page.locator('#catalog-results tbody tr')).to_have_count(3)
    page.get_by_role('searchbox').fill('Analytics check 23')
    expect(page.locator('#catalog-results tbody tr')).to_have_count(1)
    expect(page.locator('#catalog-results')).to_contain_text('Analytics check 23')
    click(page,'เลือก')
    expect(page.get_by_label('บริการ',exact=True).locator('option:checked')).to_contain_text('Analytics check 23')
    assert not errors,errors
    print('PASS platform/category search, catalog pagination and preserving selection when ordering',flush=True)


def main():
    with ExitStack() as stack:
        temporary=stack.enter_context(TemporaryDirectory())
        pw=stack.enter_context(sync_playwright())
        stack.enter_context(patch.dict(os.environ,{'SOCIALONE_DEMO':'1','SOCIAL_API_ENABLED':'1','SOCIAL_API_KEY':'browser-fixture-key'}))
        stack.enter_context(patch('server.build_opener',return_value=ReadOnlyFixture()))
        server.DB=Path(temporary)/'strict.sqlite3'
        server.init()
        local=stack.enter_context(server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler))
        server.PORT=local.server_port
        run=Thread(target=local.serve_forever,daemon=True)
        run.start()
        chrome=pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',chromium_sandbox=True)
        try:
            url=f'http://127.0.0.1:{server.PORT}/'
            folder=Path(__file__).resolve().parents[1]/'data'/'strict-ui-screenshots'
            capture(chrome,url,folder)
            # Isolate the transactional scenario from Provider fixtures used for screenshots.
            server.DB=Path(temporary)/'strict-orders.sqlite3'
            server.init()
            seed()
            order_form(chrome,url,folder)
        finally:
            chrome.close()
            local.shutdown()
            run.join()


if __name__=='__main__':
    main()

