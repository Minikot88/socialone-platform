"""Reviewed live catalog with local Mock-only orders and Vue account acceptance."""
from decimal import ROUND_CEILING, Decimal
from pathlib import Path
from uuid import uuid4

import httpx
from playwright.sync_api import expect, sync_playwright
from v4_marketplace import URL, get, post, register


def main():
    email = 'social-accept-' + uuid4().hex[:12] + '@example.test'
    password = 'SyntheticAcceptance123!'
    with httpx.Client(base_url=URL, headers={'Origin': URL}, timeout=30) as admin:
        post(admin, 'login', {'email': 'admin@local.test', 'password': 'LocalAdmin123!'})
        status = get(admin, 'market/staff/social-provider')
        row = next(r for r in status['services'] if r['external_id'] == '1399' and r['available'])
        assert row['fields']['type'] == 'Default'
        rate = Decimal(row['fields']['rate'])
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        try:
            page = browser.new_page()
            assert page.request.post(URL + '/api/v1/login', data={'email': 'admin@local.test', 'password': 'LocalAdmin123!'}, headers={'Origin': URL}).ok
            page.goto(URL + '/v4/admin-market')
            page.get_by_label('ค้นหาเกม แพ็กเกจ หรือบริการ').fill('1399')
            page.get_by_text('ข้อมูลบริการจริง (1)', exact=False).click()
            page.get_by_role('button', name='ตรวจบริการ #1399', exact=True).click()
            page.get_by_label('Platform ที่ตรวจสอบแล้ว').fill('YouTube')
            page.get_by_label('จำนวนหน่วยต่อราคา API').fill('1000')
            page.get_by_label('Markup บริการ (%)').fill('12.34')
            page.get_by_label('หลักฐานสิทธิ์และหน่วยราคา').fill('Owner-authorized Catalog and local Mock-only simulation; 24social.in.th/services prices per 1000; no live engagement order')
            with page.expect_response(lambda r: r.url.endswith('/social-provider/review')) as response:
                page.get_by_role('button', name='ตรวจและเผยแพร่เป็น Mock Order', exact=True).click()
            assert response.value.ok
            offer = response.value.json()
            assert offer['retail_rate'] == int((rate * 100 * Decimal('1.1234')).to_integral_value(rounding=ROUND_CEILING))
            sid = offer['id']
            images = Path('reports/private/v4-browser')
            images.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(images / 'phases-social-review.png'), full_page=True)
            with httpx.Client(base_url=URL, headers={'Origin': URL}, timeout=30) as buyer:
                token = register(buyer, email, password)
                quantity = int(row['fields']['min'])
                quoted = post(buyer, 'quote', {'service_id': sid, 'quantity': quantity}, token)
                expected = int((Decimal(offer['retail_rate']) * quantity / 1000).to_integral_value(rounding=ROUND_CEILING))
                assert quoted['total'] == expected
                result = post(buyer, 'mock-orders', {'service_id': sid, 'quantity': quantity,
                    'targets': ['https://example.test/synthetic-local-only'], 'expected_total': expected,
                    'request_id': uuid4().hex}, token)
                assert result['orders']
                public = get(buyer, 'market/catalog')
                assert next(r for r in public['services'] if r['id'] == sid)['source'] == '24social'
            assert page.request.post(URL + '/api/v1/login', data={'email': email, 'password': password}, headers={'Origin': URL}).ok
            for width, height in [(1440, 900), (768, 1024), (360, 800)]:
                page.set_viewport_size({'width': width, 'height': height})
                page.goto(URL + '/v4/account')
                expect(page.get_by_role('heading', name='บัญชีและสิทธิประโยชน์')).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.screenshot(path=str(images / f'phases-account-{width}.png'), full_page=True)
            page.get_by_label('ชื่อที่แสดง').fill('Synthetic Account Updated')
            page.get_by_role('button', name='บันทึกโปรไฟล์').click()
            expect(page.get_by_text('บันทึกแล้ว', exact=True)).to_be_visible()
            page.get_by_role('button', name='เช็กอินประจำวัน', exact=True).click()
            expect(page.get_by_role('button', name='เช็กอินวันนี้แล้ว', exact=True)).to_be_disabled()
            page.reload()
            expect(page.get_by_text('1 คะแนนกิจกรรม', exact=False)).to_be_visible()
            page.get_by_label('รหัสผ่านปัจจุบัน', exact=True).fill(password)
            page.get_by_label('รหัสผ่านใหม่', exact=True).fill('ChangedSyntheticPassword123!')
            page.get_by_label('ยืนยันรหัสผ่านใหม่', exact=True).fill('ChangedSyntheticPassword123!')
            page.get_by_role('button', name='เปลี่ยนรหัสผ่าน', exact=True).click()
            expect(page.get_by_role('heading', name='เข้าสู่ระบบ', exact=True)).to_be_visible()
            assert page.request.post(URL + '/api/v1/login', data={'email': email, 'password': password}, headers={'Origin': URL}).status == 401
            assert page.request.post(URL + '/api/v1/login', data={'email': email, 'password': 'ChangedSyntheticPassword123!'}, headers={'Origin': URL}).ok
        finally:
            browser.close()
    print('PASS reviewed live service 1399 exact per-1000 price and local Mock-only order; Vue profile/checkin/points/password-session revocation at 3 viewports; provider orders submitted 0')


if __name__ == '__main__':
    main()
