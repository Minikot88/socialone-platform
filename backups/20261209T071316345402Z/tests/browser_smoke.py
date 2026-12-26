"""Playwright with an isolated database and browser context on loopback."""
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import sys

from playwright.sync_api import sync_playwright, expect

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server

DEVICES = [(1920,1080),(1440,900),(1366,768),(1024,768),(768,1024),(390,844),(360,800)]


def open_menu(page, name):
    page.get_by_role('navigation').get_by_role('button',name=name,exact=True).click()


def click(page, name):
    page.get_by_role('button',name=name,exact=True).click()


def main():
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        server.DB = Path(tmp)/'browser.sqlite3'
        server.init()
        with server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler) as local:
            server.PORT = local.server_port
            thread=Thread(target=local.serve_forever,daemon=True)
            thread.start()
            browser=pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',
                chromium_sandbox=True)
            try:
                verify(browser,f'http://127.0.0.1:{server.PORT}/')
            finally:
                browser.close()
                local.shutdown()
                thread.join()


def verify(browser, url):
    page = browser.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog',lambda dialog: dialog.accept())
    page.route('**/*',lambda route: route.continue_() if route.request.url.startswith(url) else route.abort())
    page.goto(url)
    click(page,'Demo ลูกค้า')
    expect(page.locator('.metric')).to_have_count(6)
    for w,h in DEVICES:
        page.set_viewport_size({'width':w,'height':h})
        open_menu(page,'สั่งซื้อใหม่')
        expect(page.get_by_role('heading',name='ตัวอย่างคำสั่งซื้อ')).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f'Horizontal overflow at {w}x{h}'
        print(f'PASS responsive order {w}x{h}',flush=True)
    page.set_viewport_size({'width':1440,'height':900})
    open_menu(page,'รายการบริการ')
    page.get_by_role('searchbox').fill('101')
    expect(page.locator('#catalog-results tbody tr')).to_have_count(1)
    click(page,'เลือก')
    page.get_by_label('URL',exact=True).fill('https://example.test/demonstration')
    page.get_by_label('คูปอง').fill('DEMO5')
    expect(page.locator('[data-order-total]')).to_contain_text('37.05')
    click(page,'ตรวจสอบและยืนยัน')
    click(page,'ยืนยัน Mock Order')
    expect(page.get_by_role('heading',name='ประวัติการสั่งซื้อ')).to_be_visible()
    click(page,'รายละเอียด')
    expect(page.get_by_role('dialog')).to_contain_text('https://example.test/demonstration')
    click(page,'ยกเลิกและคืนเครดิต')
    expect(page.locator('#order-results')).to_contain_text('ยกเลิก')
    open_menu(page,'สั่งซื้อหลายลิงก์')
    page.get_by_label('URL แยกบรรทัดละรายการ').fill('https://example.test/one\nhttps://example.test/two')
    click(page,'ตรวจสอบและยืนยัน')
    click(page,'ยืนยัน Mock Order')
    expect(page.locator('#order-results tbody tr')).to_have_count(3)
    open_menu(page,'เติมเครดิตและประวัติ')
    click(page,'+ เติมเครดิตทดลอง')
    click(page,'ยืนยันการเติมเครดิต')
    expect(page.get_by_text('demo-transfer')).to_be_visible()
    open_menu(page,'สมาชิกและกิจกรรม')
    click(page,'เช็กอิน')
    checkin = page.locator('section.panel').filter(has=page.get_by_role('heading',name='เช็กอินรายวัน'))
    expect(checkin.locator('tbody tr')).to_have_count(1)
    open_menu(page,'ศูนย์ช่วยเหลือ')
    page.get_by_label('หัวข้อ').fill('Browser smoke')
    page.get_by_label('รายละเอียด').fill('Local mock ticket')
    click(page,'ส่งคำร้อง')
    expect(page.get_by_text('Browser smoke')).to_be_visible()
    print('PASS customer dashboard, catalog, mock order, cancel, bulk, payment, check-in, support',flush=True)
    click(page,'ออกจากระบบ')
    click(page,'Demo Admin')
    expect(page.get_by_role('heading',name='Admin Dashboard')).to_be_visible()
    expect(page.locator('#system-health')).to_contain_text('ok')
    open_menu(page,'จัดการบริการ')
    page.get_by_text('เปิดฟอร์มเพิ่มบริการ',exact=True).click()
    edit=page.locator('details[open]')
    for field,value in [('แพลตฟอร์ม','Test platform'),('หมวดหมู่','Test group'),('ชื่อบริการ','Browser service'),
                        ('หน่วย','item'),('ต้นทุน (บาท)','10'),('รายละเอียด','Local fixture')]:
        edit.get_by_label(field,exact=True).fill(value)
    edit.get_by_label('รูปแบบราคา').select_option('markup')
    edit.get_by_label('Markup (%)').fill('25')
    edit.get_by_role('button',name='บันทึกบริการ',exact=True).click()
    expect(page.get_by_text('Browser service',exact=False)).to_be_visible()
    for menu,heading in [('จัดการบริการ','จัดการบริการ'),('จัดการคำสั่งซื้อ','จัดการคำสั่งซื้อ'),
        ('Provider API','Provider API'),('จัดการผู้ใช้','จัดการผู้ใช้'),('การเงินและราคา','การเงินจำลอง'),('จัดการระบบ','จัดการระบบ')]:
        open_menu(page,menu)
        expect(page.get_by_role('heading',name=heading,exact=True)).to_be_visible()
    page.get_by_text('#1 Browser smoke',exact=True).click()
    page.get_by_label('คำตอบ').fill('Local admin reply')
    click(page,'ตอบและปิดคำร้อง')
    expect(page.locator('textarea[name=reply]')).to_have_count(0)
    page.get_by_text('#1 Browser smoke',exact=True).click()
    expect(page.locator('details[open]').filter(has_text='#1 Browser smoke')).to_contain_text('Local admin reply')
    print('PASS admin navigation and ticket response',flush=True)
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    main()

