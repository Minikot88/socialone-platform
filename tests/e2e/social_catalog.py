"""Exercise the real catalog read-only and use an isolated rehearsal for publishing tests."""
import argparse
import json
from pathlib import Path
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright
from sqlalchemy import text

from app.database.connection import build_engine
from app.publication import fixture_mode

LOGIN = {'email': 'admin@local.test', 'password': 'LocalAdmin123!'}


def admin_login(page, origin):
    assert page.request.get(origin + '/api/v1/market/staff/social-catalog').status == 401
    assert page.request.post(origin + '/api/v1/login', headers={'Origin': origin}, data=LOGIN).ok
    page.goto(origin + '/v4/th/admin-market')
    expect(page.get_by_role('heading', name='แค็ตตาล็อก 24Social')).to_be_visible()
    return page.locator('.social-admin')


def real_catalog(browser, origin, screenshots):
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    response = page.request.get(origin + '/api/v1/ready')
    assert response.ok and response.headers['x-socialone-fixtures'] == '0'
    page.goto(origin + '/v4/th/services')
    expect(page.get_by_text('ยังไม่มีบริการที่เผยแพร่', exact=True)).to_be_visible()
    assert 'Provider Balance' not in page.locator('#main-content').inner_text()
    page.screenshot(path=str(screenshots / 'public-live.png'))
    panel = admin_login(page, origin)
    summary = page.request.get(origin + '/api/v1/market/staff/social-catalog').json()['summary']
    expect(panel.locator('.social-summary')).to_contain_text(str(summary['imported']))
    assert summary['imported'] and summary['restricted']
    panel.get_by_label('แพลตฟอร์ม', exact=True).select_option('YouTube')
    panel.get_by_label('ตัวกรองสถานะ', exact=True).select_option('Restricted')
    expect(panel.locator('.social-admin-list li').first).to_contain_text('Restricted')
    panel.get_by_label('แพลตฟอร์ม', exact=True).select_option('')
    panel.get_by_label('ตัวกรองสถานะ', exact=True).select_option('')
    panel.get_by_label('ค้นหาในแค็ตตาล็อก').fill('580')
    panel.get_by_role('button', name='จัดการ #580', exact=True).click()
    expect(panel.get_by_role('heading', name='จัดการบริการ #580')).to_be_visible()
    expect(panel.get_by_text('Provider ไม่ได้ส่ง Description แยก')).to_be_visible()
    page.screenshot(path=str(screenshots / 'admin-live.png'))
    page.set_viewport_size({'width': 390, 'height': 844})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.close()
    return summary


def add_fixtures():
    samples = [('YouTube', 'Editing', 'Local editing'), ('Instagram', 'Design', 'Local artwork')]
    services = [(str(uuid4().int % 10**16 + 1), *item) for item in samples]
    with build_engine().begin() as db:
        for service_id, platform, category, name in services:
            fields = {'service': service_id, 'name': name, 'type': 'Default', 'rate': '0.25', 'currency': 'THB', 'rate_unit': '1',
                      'min': '1', 'max': '40', 'category': f'{platform} - {category}'}
            db.execute(text('INSERT INTO provider_drafts(external_id,name,category,payload) VALUES(:id,:name,:category,:payload)'),
                       {'id': service_id, 'name': name, 'category': fields['category'], 'payload': json.dumps(fields)})
    return services


def fixture_catalog(browser, origin, screenshots):
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    assert page.request.get(origin + '/api/v1/ready').headers['x-socialone-fixtures'] == '1' and fixture_mode()
    services = add_fixtures()
    panel = admin_login(page, origin)
    editor = panel.locator('.social-admin-editor')
    for service_id, platform, category, name in services:
        panel.get_by_label('ค้นหาในแค็ตตาล็อก').fill(service_id)
        panel.get_by_role('button', name=f'จัดการ #{service_id}', exact=True).click()
        expect(editor.get_by_role('heading', name=f'จัดการบริการ #{service_id}')).to_be_visible()
        for label, value in {'ชื่อที่แสดง': name, 'หมวดหมู่ที่แสดง': category, 'ราคาขาย (บาท)': '25.50',
                             'จำนวนหน่วยต่อราคาขาย': '1', 'คำอธิบายสำหรับลูกค้า': 'Local creative deliverable'}.items():
            editor.get_by_label(label, exact=True).fill(value)
        editor.get_by_role('button', name='บันทึกข้อมูลและราคาขาย', exact=True).click()
        expect(editor.locator('.social-price-history')).to_contain_text('25.50')
        policy = 'https://support.google.com/youtube/answer/3399767' if platform == 'YouTube' else 'https://help.instagram.com/477434105621119'
        editor.get_by_label('ลิงก์ข้อกำหนดของแพลตฟอร์ม').fill(policy)
        editor.get_by_label('หลักฐานวิธีส่งมอบ หน่วยราคา หรือเหตุผลที่จำกัด').fill('Reviewed scope is a local creative deliverable only.')
        editor.get_by_role('button', name='อนุมัติ', exact=True).click()
        editor.get_by_role('button', name='เผยแพร่', exact=True).click()
        expect(editor.get_by_text('Published', exact=False).first).to_be_visible()
    page.close()
    page = browser.new_page()
    for width in (1440, 390):
        page.set_viewport_size({'width': width, 'height': 900})
        page.goto(origin + '/v4/th/services')
        page.get_by_role('button', name='YouTube', exact=True).click()
        expect(page.get_by_role('heading', name='Local artwork', exact=True)).to_have_count(0)
        page.get_by_label('หมวดหมู่', exact=True).select_option('Editing')
        page.get_by_role('searchbox', name='ค้นหาบริการ', exact=True).fill(services[0][0])
        expect(page.locator('.social-offer')).to_have_count(1)
        page.locator('.social-offer button').click()
        expect(page.get_by_role('dialog')).to_contain_text('25.50')
        expect(page.get_by_role('dialog')).to_contain_text('40')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path=str(screenshots / f'public-fixture-{width}.png'))
    page.close()


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--live-port', type=int, default=18024)
    args.add_argument('--fixture-port', type=int, default=18025)
    options = args.parse_args()
    screenshots = Path('reports/private/social-catalog')
    screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        try:
            summary = real_catalog(browser, f'http://127.0.0.1:{options.live_port}', screenshots)
            fixture_catalog(browser, f'http://127.0.0.1:{options.fixture_port}', screenshots)
        finally:
            browser.close()
    print(json.dumps({'real_catalog': summary, 'browser_viewports': [1440, 390], 'provider_orders': 0}))


if __name__ == '__main__':
    main()
