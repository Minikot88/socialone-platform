"""24TERM game screens against isolated SQLite and a read-only fixture."""
from contextlib import ExitStack
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from unittest.mock import patch

from playwright.sync_api import expect, sync_playwright
from browser_e2e import session_page
from browser_reference import ReadOnlyFixture
from browser_smoke import DEVICES, click, open_menu
from test_game_topup import DETAIL, GAME, SETTINGS, envelope
import server


def transport(method,path,headers,body):
    assert method=='GET'
    if path.endswith('/products'):
        return envelope([GAME])
    if '/products/detail?' in path:
        return envelope(DETAIL)
    if path.endswith('/balance'):
        return envelope({'balance':'50.250','currency':'THB'})
    raise AssertionError(path)


def run_journey(chrome,url,folder):
    errors=[]
    owner=session_page(chrome,url,errors)
    buyer=session_page(chrome,url,errors)
    click(owner,'Demo Admin')
    expect(owner.locator('#system-health')).to_contain_text('ok')
    open_menu(owner,'24TERM Provider')
    owner.get_by_label('คำสั่งอ่าน').select_option('sync')
    click(owner,'เรียก API แบบอ่านอย่างเดียว')
    expect(owner.get_by_text('sync',exact=True)).to_be_visible()
    owner.get_by_label('คำสั่งอ่าน').select_option('balance')
    click(owner,'เรียก API แบบอ่านอย่างเดียว')
    expect(owner.get_by_text('ยอด Provider 50.250 THB',exact=False)).to_be_visible()
    expect(owner.get_by_text('CONTROLLED LIVE GAME TEST · DISABLED',exact=False)).to_be_visible()
    open_menu(owner,'จัดการเกม')
    draft=owner.get_by_text('Fixture game · Fixture pack · LIVE READ-ONLY · Draft',exact=True)
    expect(draft).to_be_visible()
    open_menu(owner,'จัดการเกม')
    for label,value in [('รหัสเกม','LOCAL-DEMO'),('รหัสแพ็กเกจ','001'),('ชื่อเกมจำลอง','Local Browser Game'),
                        ('ชื่อแพ็กเกจ','Local Fixture Pack'),('รายละเอียด','Synthetic game'),('ต้นทุนจำลอง (บาท)','12.00')]:
        owner.get_by_label(label,exact=True).fill(value)
    click(owner,'เพิ่ม Draft จำลอง')
    owner.get_by_text('Local Browser Game · Local Fixture Pack · MOCK · Draft',exact=True).click()
    owner.locator('details[open]').get_by_label('จำนวนบาทหรือเปอร์เซ็นต์',exact=True).fill('20.00')
    owner.locator('details[open]').get_by_role('button',name='บันทึกราคา',exact=True).click()
    expect(owner.get_by_text('฿20.00',exact=True)).to_be_visible()
    owner.get_by_text('Local Browser Game · Local Fixture Pack · MOCK · Draft',exact=True).click()
    owner.locator('details[open]').get_by_label('หลักฐานการตรวจสิทธิ์',exact=True).fill('Approved synthetic fixture')
    owner.locator('details[open]').get_by_role('button',name='บันทึกผลตรวจ',exact=True).click()
    expect(owner.get_by_text('Local Browser Game · Local Fixture Pack · MOCK · Published',exact=True)).to_be_visible()

    click(buyer,'Demo ลูกค้า')
    open_menu(buyer,'เติมเกม')
    buyer.get_by_label('ค้นหาเกม').fill('nothing')
    expect(buyer.locator('[data-game-grid]')).to_contain_text('ยังไม่มีรายการ')
    buyer.get_by_label('ค้นหาเกม').fill('Local Browser')
    click(buyer,'เลือก Local Browser Game')
    buyer.get_by_label('UID ผู้เล่น').fill('bad uid')
    click(buyer,'ตรวจสอบรายการเติมเกม')
    expect(buyer.locator('#game-content .error')).to_contain_text('ASCII')
    buyer.get_by_label('UID ผู้เล่น').fill('000009')
    click(buyer,'ตรวจสอบรายการเติมเกม')
    expect(buyer.get_by_role('dialog')).to_contain_text('000009')
    expect(buyer.get_by_role('dialog')).to_contain_text('20.00')
    click(buyer,'กลับไปแก้')
    expect(buyer.get_by_role('dialog')).to_have_count(0)
    click(buyer,'ตรวจสอบรายการเติมเกม')
    click(buyer,'ยืนยัน Mock Top-up')
    expect(buyer.locator('[data-history-results]')).to_contain_text('Local Browser Game')
    expect(buyer.locator('.wallet-label')).to_contain_text('230.00')
    click(buyer,'รายละเอียด')
    click(buyer,'เปิดคำร้อง')
    expect(buyer.get_by_label('หัวข้อ')).to_have_value('เติมเกม #1')
    buyer.get_by_label('รายละเอียด').fill('Synthetic support ticket')
    click(buyer,'ส่งคำร้อง')
    expect(buyer.get_by_text('เติมเกม #1',exact=True)).to_be_visible()
    open_menu(owner,'จัดการรายการเติมเกม')
    click(owner,'รายละเอียด')
    owner.get_by_label('ผลจำลอง').select_option('canceled')
    click(owner,'บันทึกผลจำลอง')
    expect(owner.locator('[data-history-results]')).to_contain_text('ยกเลิกและคืนเครดิต')
    buyer.reload()
    expect(buyer.locator('.wallet-label')).to_contain_text('250.00')
    open_menu(buyer,'สมาชิกและกิจกรรม')
    expect(buyer.get_by_text('ผลการเติมเกม',exact=True)).to_be_visible()
    expect(buyer.get_by_text('ยกเลิกและคืนเครดิต',exact=True)).to_be_visible()
    print('PASS 24TERM fixture sync and balance, Draft review, game search, UID, TEST checkout, ticket and mock refund',flush=True)

    for width,height in DEVICES:
        for page,menus in ((buyer,('เติมเกม','ประวัติเติมเกม')),
                           (owner,('24TERM Provider','จัดการเกม','จัดการรายการเติมเกม'))):
            page.set_viewport_size({'width':width,'height':height})
            for menu in menus:
                open_menu(page,menu)
                expect(page.locator('#game-content .panel').first).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,height,menu)
        print(f'PASS five game menus {width}x{height}',flush=True)

    buyer.set_viewport_size({'width':1440,'height':900})
    open_menu(buyer,'เติมเกม')
    expect(buyer.locator('[data-game-grid]')).to_be_visible()
    folder.mkdir(parents=True,exist_ok=True)
    buyer.screenshot(path=str(folder/'game-catalog.png'),animations='disabled')
    assert not errors,errors


def main():
    with ExitStack() as stack:
        temp=stack.enter_context(TemporaryDirectory())
        pw=stack.enter_context(sync_playwright())
        stack.enter_context(patch.dict(os.environ,{**SETTINGS,'SOCIALONE_DEMO':'1'}))
        stack.enter_context(patch('term24.read_transport',side_effect=transport))
        stack.enter_context(patch('server.build_opener',return_value=ReadOnlyFixture()))
        server.DB=Path(temp)/'24term-browser.sqlite3'
        server.init()
        local=stack.enter_context(server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler))
        server.PORT=local.server_port
        worker=Thread(target=local.serve_forever,daemon=True)
        worker.start()
        chrome=pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe',chromium_sandbox=True)
        try:
            run_journey(chrome,f'http://127.0.0.1:{server.PORT}/',Path(__file__).resolve().parents[1]/'data'/'24term-browser')
        finally:
            chrome.close()
            local.shutdown()
            worker.join()


if __name__=='__main__':
    main()
