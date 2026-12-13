"""Exercise local customer, owner and delegated staff journeys through Chrome."""
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from unittest.mock import patch
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
from browser_smoke import DEVICES, click, open_menu

ACCOUNT=f'e2e-{uuid4().hex[:12]}@local.test'
INITIAL_PASSWORD='InitialLocal123!'
UPDATED_PASSWORD='UpdatedLocal456!'


def report(label):
    print(f'PASS {label}',flush=True)


def login(page,email,password):
    page.get_by_label('อีเมล',exact=True).fill(email)
    page.get_by_label('รหัสผ่าน',exact=True).fill(password)
    click(page,'เข้าสู่ระบบ')


def session_page(browser,url,errors):
    page=browser.new_page()
    page.set_default_timeout(8000)
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('dialog',lambda dialog:dialog.accept())
    page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url) else route.abort())
    page.goto(url)
    return page


def admin_action(page,button,oid=None):
    rows=page.locator('#order-results tr').filter(has=page.get_by_role('button',name='รายละเอียด',exact=True))
    row=rows.filter(has_text=f'#{oid}') if oid is not None else rows.first
    row.get_by_role('button',name='รายละเอียด',exact=True).click()
    modal=page.get_by_role('dialog')
    modal.get_by_role('button',name=button,exact=True).click()
    expect(modal).to_have_count(0)


def customer_journey(page):
    login(page,ACCOUNT,INITIAL_PASSWORD)
    expect(page.locator('#auth-error')).not_to_be_empty()
    click(page,'ยังไม่มีบัญชี? สมัครสมาชิก')
    for name,value in [('ชื่อ','Test Buyer'),('อีเมล',ACCOUNT),('รหัสผ่าน',INITIAL_PASSWORD)]:
        page.get_by_label(name,exact=True).fill(value)
    page.get_by_label('ยืนยันรหัสผ่าน',exact=True).fill('WrongFixture123!')
    click(page,'สมัครสมาชิก')
    expect(page.locator('#auth-error')).to_contain_text('รหัสผ่านที่ยืนยันไม่ตรงกัน')
    page.get_by_label('ยืนยันรหัสผ่าน',exact=True).fill(INITIAL_PASSWORD)
    click(page,'สมัครสมาชิก')
    expect(page.locator('.metric')).to_have_count(6)
    click(page,'Test Buyer')
    page.get_by_label('ชื่อ',exact=True).fill('Browser Buyer')
    click(page,'บันทึก')
    expect(page.get_by_role('button',name='Browser Buyer',exact=True)).to_be_visible()
    page.get_by_label('รหัสผ่านปัจจุบัน',exact=True).fill(INITIAL_PASSWORD)
    page.get_by_label('รหัสผ่านใหม่',exact=True).fill(UPDATED_PASSWORD)
    click(page,'เปลี่ยนรหัสผ่านและออกจากระบบ')
    expect(page.locator('#auth-form')).to_be_visible()
    login(page,ACCOUNT,INITIAL_PASSWORD)
    expect(page.locator('#auth-error')).not_to_be_empty()
    login(page,ACCOUNT,UPDATED_PASSWORD)
    expect(page.get_by_role('button',name='Browser Buyer',exact=True)).to_be_visible()
    report('authentication, registration, profile, password rotation and session revocation')

    open_menu(page,'รายการบริการ')
    page.get_by_label('แพลตฟอร์ม',exact=True).select_option('Digital')
    page.get_by_label('หมวดหมู่',exact=True).select_option('Consulting')
    expect(page.locator('#catalog-results tbody tr')).to_have_count(1)
    page.get_by_role('searchbox').fill('nothing-to-match')
    expect(page.locator('#catalog-results')).to_contain_text('ยังไม่มีรายการ')
    page.get_by_role('searchbox').fill('101')
    click(page,'เลือก')
    page.get_by_label('URL',exact=True).fill('https://example.test/e2e')
    page.get_by_label('คูปอง').fill('DEMO5')
    expect(page.locator('[data-order-total]')).to_contain_text('37.05')
    click(page,'ตรวจสอบและยืนยัน')
    click(page,'ยืนยัน Mock Order')
    expect(page.locator('#mock-order-form .error')).to_contain_text('เครดิต')
    # Confirm the rejection did not book a transaction before topping up.
    with server.db() as c:
        assert c.execute('SELECT count(*) FROM orders').fetchone()[0]==0
    open_menu(page,'เติมเครดิตและประวัติ')
    click(page,'+ เติมเครดิตทดลอง')
    click(page,'ยืนยันการเติมเครดิต')
    expect(page.get_by_text('demo-transfer',exact=True)).to_be_visible()
    open_menu(page,'สั่งซื้อใหม่')
    page.get_by_label('URL',exact=True).fill('https://example.test/e2e')
    page.get_by_label('คูปอง').fill('DEMO5')
    expect(page.locator('[data-order-total]')).to_contain_text('37.05')
    click(page,'ตรวจสอบและยืนยัน')
    click(page,'ยืนยัน Mock Order')
    expect(page.locator('#order-results')).to_contain_text('37.05')
    report('catalog platform/category filters, search, empty state, error state, wallet, coupon and mock order')
    open_menu(page,'สมาชิกและกิจกรรม')
    click(page,'เช็กอิน')
    expect(page.locator('section.panel').filter(has=page.get_by_role('heading',name='เช็กอินรายวัน')).locator('tbody tr')).to_have_count(1)
    open_menu(page,'ศูนย์ช่วยเหลือ')
    page.get_by_label('หัวข้อ').fill('E2E support')
    page.get_by_label('รายละเอียด').fill('A simulated ticket')
    click(page,'ส่งคำร้อง')
    expect(page.get_by_text('E2E support',exact=True)).to_be_visible()
    report('membership, check-in and support ticket')


def workflow(owner,buyer):
    click(owner,'Demo Admin')
    expect(owner.locator('#system-health')).to_contain_text('ok')
    open_menu(owner,'จัดการคำสั่งซื้อ')
    admin_action(owner,'อัปเดตสถานะ')
    expect(owner.locator('#order-results')).to_contain_text('กำลังดำเนินการ')
    admin_action(owner,'อัปเดตสถานะ')
    expect(owner.locator('#order-results')).to_contain_text('สำเร็จ')
    open_menu(buyer,'ประวัติการสั่งซื้อ')
    buyer.reload()
    open_menu(buyer,'ประวัติการสั่งซื้อ')
    click(buyer,'รายละเอียด')
    click(buyer,'ขอเติมซ้ำ')
    expect(buyer.get_by_role('dialog')).to_have_count(0)
    admin_action(owner,'จำลองเติมซ้ำสำเร็จ')
    admin_action(owner,'คืนเครดิตทดลอง')
    expect(owner.locator('#order-results')).to_contain_text('คืนเครดิตแล้ว')
    buyer.reload()
    open_menu(buyer,'ประวัติการสั่งซื้อ')
    click(buyer,'รายละเอียด')
    expect(buyer.get_by_role('dialog')).to_contain_text('คืนเครดิตแล้ว')
    expect(buyer.get_by_role('dialog')).to_contain_text('เติมซ้ำ: สำเร็จ')
    click(buyer,'ปิด')
    open_menu(owner,'การเงินและราคา')
    expect(owner.get_by_text('refund',exact=True).first).to_be_visible()
    open_menu(owner,'จัดการระบบ')
    ticket=owner.locator('details').filter(has_text='E2E support').first
    ticket.locator('summary').click()
    ticket.get_by_label('คำตอบ').fill('E2E reply')
    ticket.get_by_role('button',name='ตอบและปิดคำร้อง',exact=True).click()
    expect(ticket.locator('textarea[name=reply]')).to_have_count(0)
    open_menu(owner,'Provider API')
    owner.locator('select[name=provider_allowed]').select_option('0')
    with owner.expect_response(lambda response: response.url.endswith('/api/admin/settings')) as saved:
        click(owner,'บันทึก')
    assert saved.value.ok
    expect(owner.locator('#toast')).to_contain_text('บันทึกแล้ว')
    expect(owner.get_by_role('button',name='อ่านรายการบริการ',exact=True)).to_be_disabled()
    expect(owner.locator('form[data-portal-form="admin/settings"]').get_by_role('button',name='บันทึก',exact=True)).to_be_enabled()
    report('owner state transitions, refill, refund, financial ledger, support reply, provider configuration')


def staff_journey(owner,buyer,url):
    role_name='Support shift '+uuid4().hex[:6]
    open_menu(owner,'สิทธิ์ผู้ดูแล')
    owner.get_by_label('ชื่อบทบาท',exact=True).first.fill(role_name)
    owner.get_by_label('จัดการคำร้อง ประกาศ และ FAQ',exact=True).first.check()
    click(owner,'บันทึกบทบาท')
    expect(owner.locator('summary').filter(has_text=role_name)).to_have_count(1)
    assignment=owner.locator('details').filter(has=owner.get_by_text('Browser Buyer · '+ACCOUNT,exact=True))
    assignment.locator('summary').click()
    assignment.get_by_label('บทบาท',exact=True).select_option(label=role_name)
    with owner.expect_response(lambda response: response.url.endswith('/api/admin/role-assignment')) as saved:
        assignment.get_by_role('button',name='บันทึกการมอบหมาย',exact=True).click()
    assert saved.value.ok
    expect(assignment.locator('form')).not_to_be_visible()

    buyer.reload()
    expect(buyer.get_by_role('heading',name='Admin Dashboard')).to_be_visible()
    open_menu(buyer,'จัดการระบบ')
    expect(buyer.get_by_role('navigation').get_by_role('button',name='สิทธิ์ผู้ดูแล')).to_have_count(0)
    expect(buyer.get_by_role('navigation').get_by_role('button',name='Provider API')).to_have_count(0)
    expect(buyer.get_by_role('button',name='สำรองฐานข้อมูล')).to_have_count(0)
    check=buyer.evaluate("""async () => {
        const {user} = await (await fetch('/api/me')).json();
        const denied=await fetch('/api/admin/settings',{method:'POST',
            headers:{'Content-Type':'application/json','X-CSRF-Token':user.csrf},
            body:JSON.stringify({provider_allowed:1})});
        return denied.status;
    }""")
    assert check==403
    assignment.locator('summary').click()
    assignment.get_by_label('บทบาท',exact=True).select_option('')
    with owner.expect_response(lambda response: response.url.endswith('/api/admin/role-assignment')) as saved:
        assignment.get_by_role('button',name='บันทึกการมอบหมาย',exact=True).click()
    assert saved.value.ok
    expect(assignment.locator('form')).not_to_be_visible()

    buyer.reload()
    expect(buyer.get_by_role('navigation').get_by_role('button',name='สั่งซื้อใหม่')).to_be_visible()
    report('role creation and assignment, restricted menus and backend API, permission revocation')


def responsive(buyer,owner):
    menus_customer=('ภาพรวม','สั่งซื้อใหม่','สั่งซื้อหลายลิงก์','รายการบริการ','ประวัติการสั่งซื้อ',
                    'เติมเครดิตและประวัติ','สมาชิกและกิจกรรม','ศูนย์ช่วยเหลือ')
    menus_admin=('ภาพรวม','จัดการบริการ','จัดการคำสั่งซื้อ','Provider API','จัดการผู้ใช้',
                 'การเงินและราคา','จัดการระบบ','สิทธิ์ผู้ดูแล')
    for w,h in DEVICES:
        for page,menus in ((buyer,menus_customer),(owner,menus_admin)):
            page.set_viewport_size({'width':w,'height':h})
            for menu in menus:
                open_menu(page,menu)
                expect(page.locator('main h1')).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),f'{w}x{h}: {menu}'
        report(f'responsive customer/admin 16 pages {w}x{h}')


def verify_database():
    with server.db() as c:
        buyer=c.execute('SELECT id,balance FROM users WHERE email=?',(ACCOUNT,)).fetchone()
        entries=c.execute('SELECT kind,amount FROM ledger WHERE user_id=? ORDER BY id',(buyer['id'],)).fetchall()
        assert [tuple(row) for row in entries]==[('demo_topup',10000),('order',-3705),('refund',3705)]
        assert buyer['balance']==sum(row['amount'] for row in entries)==10000
        assert c.execute('SELECT count(*) FROM orders').fetchone()[0]==1
        assert c.execute('SELECT count(*) FROM refunded_orders').fetchone()[0]==1
        assert c.execute("SELECT status FROM refills").fetchone()[0]=='completed'
        assert c.execute('PRAGMA quick_check').fetchone()[0]=='ok'
        assert not c.execute('PRAGMA foreign_key_check').fetchall()
    report('SQLite and exact post-run wallet ledger reconciliation')


def main():
    with TemporaryDirectory() as tmp,sync_playwright() as pw,patch.dict(os.environ,{'SOCIAL_API_ENABLED':'0'}):
        server.DB=Path(tmp)/'e2e.sqlite3'
        server.init()
        with server.db() as c:
            assert c.execute('PRAGMA quick_check').fetchone()[0]=='ok'
            assert c.execute('SELECT count(*) FROM orders').fetchone()[0]==0
        report('SQLite integrity and zero orders before test')
        with server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler) as local:
            server.PORT=local.server_port
            run=Thread(target=local.serve_forever,daemon=True)
            run.start()
            chrome=pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',chromium_sandbox=True)
            try:
                url=f'http://127.0.0.1:{server.PORT}/'
                errors=[]
                buyer=session_page(chrome,url,errors)
                owner=session_page(chrome,url,errors)
                customer_journey(buyer)
                workflow(owner,buyer)
                staff_journey(owner,buyer,url)
                responsive(buyer,owner)
                assert not errors,errors
                verify_database()
            finally:
                chrome.close()
                local.shutdown()
                run.join()


if __name__=='__main__':
    main()

