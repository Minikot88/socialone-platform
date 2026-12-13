"""Local customer/admin acceptance for preferences, support and cart UI."""
import os
from pathlib import Path
from uuid import uuid4

import httpx
from playwright.sync_api import expect, sync_playwright
from v4_marketplace import URL, get, notify, post, register


def main():
    if os.environ.get('SOCIALONE_CONFIRM_MARKETPLACE_TEST') != '1':
        raise SystemExit('Select isolated V4 Test')
    suffix = uuid4().hex[:10]
    email = f'care-{suffix}@example.test'
    password = 'SyntheticPassword123!'
    with (httpx.Client(base_url=URL, headers={'Origin': URL}, timeout=30) as admin,
          httpx.Client(base_url=URL, headers={'Origin': URL}, timeout=30) as first,
          httpx.Client(base_url=URL, headers={'Origin': URL}, timeout=30) as second):
        owner = post(admin, 'login', {'email': 'admin@local.test', 'password': 'LocalAdmin123!'})['user']
        csrf = register(first, email, password)
        other = register(second, f'other-care-{suffix}@example.test', password)
        post(first, 'market/preferences', {'game_updates': False, 'restock': False}, csrf)
        assert not get(first, 'market/preferences')['game_updates']
        assert get(second, 'market/preferences')['game_updates']
        post(first, 'market/preferences', {'game_updates': 'false', 'restock': True}, csrf, expected=422)
        post(first, 'market/support/tickets', {'subject': 'Invalid order link', 'message': 'Synthetic message',
                                            'order_kind': 'shop', 'order_id': 999999999}, csrf, expected=404)
        tid = post(first, 'market/support/tickets', {'subject': 'Synthetic Care ' + suffix, 'message': 'Original customer message'}, csrf)['id']
        get(second, f'market/support/tickets/{tid}', expected=404)
        post(second, f'market/support/tickets/{tid}/messages', {'message': 'Unauthorized message'}, other, expected=404)
        post(first, f'market/support/tickets/{tid}/assignment', {'priority': 'high', 'status': 'closed'}, csrf, expected=403)
        post(admin, f'market/support/tickets/{tid}/assignment', {'priority': 'high', 'status': 'closed', 'assigned_to': owner['id']}, owner['csrf'])
        row = next(t for t in get(admin, 'market/support/tickets')['tickets'] if t['id'] == tid)
        assert row['priority'] == 'high' and row['assigned_to'] == owner['id']
        post(admin, f'market/support/tickets/{tid}/messages', {'message': 'Synthetic staff response'}, owner['csrf'])
        post(first, f'market/support/tickets/{tid}/messages', {'message': 'Customer follow-up'}, csrf)
        thread = get(first, f'market/support/tickets/{tid}')
        assert len(thread['messages']) == 2 and thread['ticket']['status'] == 'open'
        event = notify(first, 'SUPPORT_REPLY', 'ticket-message:' + str(thread['messages'][0]['id']))
        assert event
        sku = 'CARE-' + suffix.upper()
        pid = post(admin, 'shop/staff/products', {'sku': sku, 'name': 'Synthetic Browser Cart ' + suffix,
                   'game': 'Test', 'category': 'license', 'description': 'Synthetic fixture', 'platform': 'Local',
                   'region': 'Test', 'warranty': 'Synthetic warranty terms', 'resale_record': 'SYNTHETIC',
                   'price': 2000, 'cost': 500, 'state': 'published', 'featured': False}, owner['csrf'])['id']
        post(admin, f'shop/staff/products/{pid}/stock', {'codes': ['SYNTH-' + uuid4().hex]}, owner['csrf'])
        # Events reach opted-in subscribers; disabled game notifications remain absent.
        game = 'Care Game ' + suffix
        for client, token in [(first, csrf), (second, other)]:
            post(client, 'market/follows', {'game': game, 'enabled': True}, token)
        slug = 'care-' + suffix
        post(admin, 'market/staff/articles', {'slug': slug, 'title': 'Synthetic game event', 'summary': 'Fixture',
             'body': 'Synthetic event', 'category': 'skin', 'game': game, 'source_url': 'https://example.test/official',
             'verified': True, 'state': 'published'}, owner['csrf'])
        notify(second, 'NEW_SKIN', slug)
        assert not any(n['reference'] == slug for n in get(first, 'market/notifications')['items'])
    print('PASS preferences isolation/strict types and worker suppression; support ownership, assignment, immutable thread, reopen and required support notification', flush=True)
    images = Path('reports/private/v4-browser') / f'care-{suffix}'
    images.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        try:
            page = browser.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            assert page.request.post(URL + '/api/v1/login', data={'email': email, 'password': password}, headers={'Origin': URL}).ok
            page.goto(URL + '/v4/shop?q=' + sku)
            page.get_by_role('button', name='เพิ่มลงตะกร้า', exact=True).click()
            expect(page.get_by_text('ตะกร้ายังว่าง', exact=True)).to_have_count(0)
            page.get_by_role('button', name='ตรวจราคาตะกร้า', exact=True).click()
            expect(page.get_by_role('button', name='ยืนยันชำระตะกร้า')).to_be_visible()
            page.get_by_role('button', name='พักสต็อก 5 นาที', exact=True).click()
            expect(page.get_by_text('พักรหัสสินค้าแล้ว ยังไม่หักเครดิตทดลอง', exact=True)).to_be_visible()
            page.get_by_role('button', name='ยืนยันชำระตะกร้า').click()
            expect(page.get_by_text('ชำระด้วยเครดิตทดลองสำเร็จ ใบรายการ #', exact=False)).to_be_visible()
            for path, heading in [('shop', 'ตะกร้าของฉัน · กระเป๋าทดลอง'), ('help', 'คำร้องและบทสนทนา'), ('notifications', 'ตั้งค่าการแจ้งเตือน')]:
                for width, height in [(1440, 900), (768, 1024), (360, 800)]:
                    page.set_viewport_size({'width': width, 'height': height})
                    page.goto(URL + '/v4/' + path)
                    expect(page.get_by_role('heading', name=heading, exact=True)).to_be_visible()
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (path, width)
                    page.screenshot(path=str(images / f'care-{path}-{width}.png'), full_page=True)
            page.goto(URL + '/v4/purchases')
            page.get_by_role('button', name='ขอคืนเครดิตตามเงื่อนไขรับประกัน').first.click()
            page.get_by_label('เหตุผลขอคืนเครดิต').fill('Synthetic browser warranty claim')
            page.get_by_role('button', name='ส่งคำขอคืนเครดิต', exact=True).click()
            expect(page.get_by_text('ส่งคำขอคืนเครดิตแล้ว รอทีมงานตรวจสอบ')).to_be_visible()
            assert not errors, errors
            assert page.request.post(URL + '/api/v1/login', data={'email': 'admin@local.test', 'password': 'LocalAdmin123!'}, headers={'Origin': URL}).ok
            page.goto(URL + '/v4/admin-market')
            page.get_by_role('button', name='การเงินทดสอบ', exact=True).click()
            expect(page.get_by_role('heading', name='รายงานร้านรหัสเกม · TEST WALLET')).to_be_visible()
            page.get_by_role('button', name='Providers & Pricing', exact=True).click()
            expect(page.get_by_role('button', name='Sync 24Social', exact=True)).to_be_disabled()
            catalog = page.request.get(URL + '/api/v1/admin/game-catalog').json()['packages']
            sample = next(p for p in catalog if p['source'] == 'mock')
            page.get_by_label('ค้นหาเกม แพ็กเกจ หรือบริการ').fill(sample['game_name'])
            page.get_by_text('เลือกแพ็กเกจ (แสดง 100 รายการแรกจากผลค้นหา)', exact=True).click()
            page.get_by_role('button', name=sample['game_name'] + ' · ' + sample['name'], exact=False).first.click()
            page.get_by_label('Markup (%)', exact=True).fill('12.34')
            with page.expect_response(lambda r: r.url.endswith('/admin/game-price') and r.request.method == 'POST') as updated:
                with page.expect_event('dialog') as confirmation:
                    page.get_by_role('button', name='บันทึกราคาแพ็กเกจ', exact=True).click()
                confirmation.value.accept()
            assert updated.value.ok
            from decimal import ROUND_HALF_UP, Decimal
            expected = int((Decimal(sample['cost']) * 100 * Decimal('1.1234')).quantize(Decimal(1), rounding=ROUND_HALF_UP))
            updated_catalog = page.request.get(URL + '/api/v1/admin/game-catalog').json()
            assert next(p for p in updated_catalog['packages'] if p['id'] == sample['id'])['retail'] == expected
            page.screenshot(path=str(images / 'care-admin.png'), full_page=True)
        finally:
            browser.close()
    print('PASS Chrome cart purchase, warranty/refund request, customer support/preferences at 3 viewports and Admin Test Wallet reports/fixture pricing; no external provider calls')


if __name__ == '__main__':
    main()
