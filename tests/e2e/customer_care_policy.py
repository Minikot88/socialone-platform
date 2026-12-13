"""Playwright acceptance on the dedicated synthetic customer-care runtime."""
import os
from base64 import b64decode, b64encode
from io import BytesIO
from pathlib import Path
from uuid import uuid4

from PIL import Image, PngImagePlugin
from playwright.sync_api import expect, sync_playwright
from sqlalchemy import text

import server
from app.database.connection import build_engine

ORIGIN = os.environ.get('SOCIALONE_E2E_URL', 'http://127.0.0.1:18015')
PASSWORD = 'CareBrowserSynthetic123!'
def attachment_fixture():
    output = BytesIO()
    metadata = PngImagePlugin.PngInfo()
    metadata.add_text('Description', 'Synthetic browser attachment metadata')
    with Image.new('RGB', (3, 2), 'navy') as image:
        image.save(output, format='PNG', pnginfo=metadata)
    return b64encode(output.getvalue()).decode('ascii')


PNG = attachment_fixture()


def sign_in(page, address, route):
    response = page.request.post(ORIGIN + '/api/v1/login', data={'email': address, 'password': PASSWORD},
                                 headers={'Origin': ORIGIN})
    assert response.ok, response.text()
    page.goto(ORIGIN + '/v4/th/' + route)


def main():
    if ORIGIN != 'http://127.0.0.1:18015':
        raise SystemExit('Customer care browser writes require the isolated loopback port 18015')
    if os.getenv('SOCIALONE_CARE_TEST_DB') != '1' or os.getenv('SOCIALONE_DATABASE_URL') != (
        'postgresql+psycopg://postgres@127.0.0.1:55444/socialone_db'
    ):
        raise SystemExit('Use the dedicated synthetic customer care runtime')
    suffix = uuid4().hex[:10]
    customer = f'care-client-{suffix}@example.test'
    staff = f'care-staff-{suffix}@example.test'
    engine = build_engine()
    try:
        with engine.begin() as db:
            for address, role in [(customer, 'customer'), (staff, 'admin')]:
                db.execute(text('INSERT INTO users(email,name,password,role) VALUES(:email,:email,:password,:role)'),
                           {'email': address, 'password': server.password_hash(PASSWORD), 'role': role})
    finally:
        engine.dispose()
    with sync_playwright() as pw:
        chrome = Path('C:/Program Files/Google/Chrome/Application/chrome.exe')
        browser = pw.chromium.launch(executable_path=chrome if chrome.is_file() else None, args=['--disable-gpu'])
        try:
            customer_page = browser.new_page(viewport={'width': 375, 'height': 812})
            staff_page = browser.new_page(viewport={'width': 1440, 'height': 900})
            errors = []
            for page in (customer_page, staff_page):
                page.on('pageerror', lambda failure: errors.append(str(failure)))
            customer_page.goto(ORIGIN + '/v4/th/help')
            expect(customer_page.get_by_role('heading', name='ช่วยเหลือ', exact=True, level=1)).to_be_visible()
            customer_page.get_by_role('link', name='คลังความรู้', exact=True).click()
            customer_page.get_by_label('ค้นหาคำถามหรือคู่มือ').fill('UID')
            expect(customer_page.get_by_role('link', name='เติมเกมและตรวจ UID อย่างไร')).to_be_visible()
            customer_page.get_by_label('ค้นหาคำถามหรือคู่มือ').fill('no-existing-guide')
            expect(customer_page.get_by_text('ไม่พบคำตอบที่ตรงกับคำค้น')).to_be_visible()
            customer_page.get_by_role('link', name='คำถามที่พบบ่อย', exact=True).click()
            expect(customer_page.get_by_role('heading', name='SocialOne Local รับชำระเงินจริงหรือไม่')).to_be_visible()

            sign_in(customer_page, customer, 'support')
            subject = 'Care browser ' + suffix
            customer_page.get_by_label('หัวข้อคำร้อง').fill(subject)
            customer_page.get_by_label('รายละเอียดคำร้อง').fill('Synthetic customer question')
            customer_page.get_by_label('ไฟล์แนบคำร้อง', exact=False).set_input_files({
                'name': 'care.png', 'mimeType': 'image/png', 'buffer': b64decode(PNG),
            })
            customer_page.get_by_role('button', name='สร้างคำร้อง', exact=True).click()
            expect(customer_page.get_by_text('สร้างคำร้องแล้ว', exact=True)).to_be_visible()
            with customer_page.expect_download() as info:
                customer_page.get_by_role('link', name='ดาวน์โหลด care.png', exact=False).click()
            canonical = info.value.path().read_bytes()
            assert canonical != b64decode(PNG) and len(canonical) <= 1_048_576
            with Image.open(BytesIO(canonical)) as image:
                image.load()
                assert image.format == 'PNG' and image.size == (3, 2)
                assert image.getpixel((0, 0)) == (0, 0, 128)
                assert 'Description' not in image.info

            sign_in(staff_page, staff, 'admin-market?tab=support')
            staff_page.get_by_role('button', name=subject, exact=False).click()
            staff_page.get_by_label('ตอบในบทสนทนา').fill('Synthetic staff response')
            staff_page.get_by_role('button', name='ส่งข้อความ', exact=True).click()
            expect(staff_page.get_by_text('Synthetic staff response', exact=True)).to_be_visible()
            staff_page.get_by_label('ผู้รับผิดชอบ').select_option(label=next(
                o.inner_text() for o in staff_page.get_by_label('ผู้รับผิดชอบ').locator('option').all() if staff in o.inner_text()
            ))
            staff_page.get_by_label('ความสำคัญ').select_option('high')
            staff_page.get_by_label('สถานะคำร้อง').select_option('closed')
            staff_page.get_by_role('button', name='บันทึกสถานะและมอบหมาย').click()
            expect(staff_page.get_by_text('เปิด → ปิดแล้ว', exact=False)).to_be_visible()
            customer_page.reload()
            customer_page.get_by_role('button', name=subject, exact=False).click()
            customer_page.get_by_label('คะแนนความพึงพอใจ').select_option('4')
            customer_page.get_by_label('ข้อเสนอแนะเพิ่มเติม').fill('Resolved from browser')
            feedback_form = customer_page.locator('form').filter(has=customer_page.get_by_label('คะแนนความพึงพอใจ'))
            feedback_form.get_by_role('button', name='บันทึก', exact=True).click()
            expect(customer_page.get_by_text('บันทึกคะแนนแล้ว')).to_be_visible()
            assert customer_page.evaluate('document.documentElement.scrollWidth <= innerWidth')

            for path in ('about', 'contact', 'policies/terms', 'policies/privacy', 'policies/cookies',
                         'policies/refunds', 'policies/warranty', 'policies/payments', 'policies/game-code-delivery'):
                customer_page.goto(ORIGIN + '/v4/th/' + path)
                expect(customer_page.get_by_role('heading', name='ฉบับรอตรวจทาน')).to_be_visible()
                assert customer_page.evaluate('document.documentElement.scrollWidth <= innerWidth'), path
            customer_page.goto(ORIGIN + '/v4/th/policies/cookies')
            preference = customer_page.get_by_label('จดจำภาษาและธีมในเบราว์เซอร์นี้')
            expect(preference).not_to_be_checked()
            preference.check()
            customer_page.get_by_role('button', name='บันทึกการตั้งค่า').click()
            assert any(cookie['name'] == 'socialone-display-locale' for cookie in customer_page.context.cookies())
            customer_page.reload()
            expect(preference).to_be_checked()
            preference.uncheck()
            customer_page.get_by_role('button', name='บันทึกการตั้งค่า').click()
            assert not any(cookie['name'] == 'socialone-display-locale' for cookie in customer_page.context.cookies())
            assert not errors, errors
        finally:
            browser.close()
    print('PASS Help Center, customer submission/download, staff response/assignment/closure, feedback, nine policy pages, and cookie opt-in/revocation')


if __name__ == '__main__':
    main()
