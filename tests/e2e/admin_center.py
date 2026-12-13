"""Verify the V4 Admin Center in Chrome against an isolated loopback rehearsal."""
import os
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright
from sqlalchemy.engine import make_url

MENU_NAMES = (
    'Business Dashboard', 'Customer Management', 'Roles and Permissions', 'Providers',
    'Games', 'Packages', 'Services', 'Products', 'Inventory', 'Orders', 'Payments',
    'Wallets', 'Refunds', 'Pricing', 'Promotions', 'Membership', 'Content', 'SEO',
    'Notifications', 'Support', 'Reports', 'System Administration',
)
ORIGIN = 'http://127.0.0.1:' + os.getenv('SOCIALONE_HTTP_PORT', '18015')
PASSWORD = 'OnlyForLocalTest123!'


def post(page, path, data, csrf=None):
    response = page.request.post(ORIGIN + '/api/v1/' + path, data=data, headers={
        'Origin': ORIGIN, 'X-CSRF-Token': csrf or '',
    })
    assert response.ok, (path, response.status, response.text())
    return response.json()


def admin_menu(page, name):
    return page.get_by_role('navigation', name='เมนู Admin Center').get_by_role('button', name=name, exact=True)


def main():
    db = make_url(os.environ['SOCIALONE_DATABASE_URL'])
    assert os.getenv('SOCIALONE_REHEARSAL') == '1'
    assert (db.host, db.database) == ('127.0.0.1', 'socialone_restore_v4')
    assert db.port in (55432, 55437)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel='chrome')
        owner = browser.new_page(accept_downloads=True)
        catalog = browser.new_page(viewport={'width': 390, 'height': 844})
        reviewer = browser.new_page()
        customer = browser.new_page()
        failures = []
        for page in (owner, catalog, reviewer, customer):
            page.on('pageerror', lambda error: failures.append(str(error)))
        account = post(owner, 'login', {'email': 'admin@local.test', 'password': 'LocalAdmin123!'})['user']
        for page, permission in ((catalog, 'catalog'), (reviewer, 'publish'), (customer, None)):
            email = uuid4().hex + '@local.test'
            login = {'email': email, 'password': PASSWORD}
            identity = post(page, 'register', {**login, 'name': 'Local Admin Center check'})['user']
            if permission:
                role = post(owner, 'admin/role', {'name': permission + ' ' + uuid4().hex,
                            'permissions': [permission]}, account['csrf'])
                post(owner, 'admin/role-assignment', {'id': identity['id'], 'role_id': role['id']}, account['csrf'])
                post(page, 'login', login)

        owner.goto(ORIGIN + '/v4/th/admin')
        for name in MENU_NAMES:
            with owner.expect_response(lambda response: '/api/v1/admin-center/lists/' in response.url) as result:
                admin_menu(owner, name).click()
            heading = 'สถานะการส่งแจ้งเตือนในแอป' if name == 'Notifications' else name
            expect(owner.get_by_role('heading', name=heading, exact=True)).to_be_visible()
            expect(admin_menu(owner, name)).to_have_attribute('aria-current', 'page')
            assert result.value.ok, (name, result.value.status)
        assert owner.get_by_role('alert').count() == 0
        admin_menu(owner, 'Reports').click()
        with owner.expect_download() as download:
            owner.get_by_role('link', name='ส่งออก CSV').click()
        csv_file = download.value.path().read_text(encoding='utf-8')
        assert csv_file.startswith('scope,metric,count,amount_satang')
        assert '@local.test' not in csv_file and 'user_id' not in csv_file

        catalog.goto(ORIGIN + '/v4/th/admin?section=services')
        expect(admin_menu(catalog, 'Reports')).to_have_count(0)
        expect(admin_menu(catalog, 'Roles and Permissions')).to_have_count(0)
        token = uuid4().hex[:10]
        name = 'Local design ' + token
        catalog.get_by_role('button', name='สร้างรายการ').click()
        for label, value in [('ชื่อบริการ', name), ('หมวดหมู่', 'Creative'), ('แพลตฟอร์ม', 'Local'),
                             ('รายละเอียด', 'Admin Center browser validation'), ('หน่วย', 'hour'), ('ต้นทุน (สตางค์)', '1000')]:
            catalog.get_by_label(label, exact=True).fill(value)
        catalog.get_by_label('วิธีราคา').select_option('percentage')
        catalog.get_by_label('Markup (%)', exact=True).fill('25')
        catalog.get_by_role('button', name='บันทึกฉบับร่าง').click()
        expect(catalog.get_by_text('บันทึกแล้ว', exact=True)).to_be_visible()
        catalog.get_by_role('searchbox', name='ค้นหา', exact=True).fill(token)
        catalog.get_by_role('button', name='ค้นหา', exact=True).last.click()
        item = catalog.get_by_role('row').filter(has_text=name)
        item.get_by_role('button').click()
        record_id = item.get_by_role('cell').nth(1).inner_text()
        catalog.get_by_role('button', name='ส่งฉบับร่างเพื่อตรวจ').click()
        expect(catalog.get_by_text('บันทึกแล้ว', exact=True)).to_be_visible()
        assert catalog.evaluate('document.documentElement.scrollWidth <= window.innerWidth')

        reviewer.goto(ORIGIN + '/v4/th/admin?section=reviews')
        expect(admin_menu(reviewer, 'Services')).to_have_count(0)
        reviewer.get_by_role('searchbox', name='ค้นหา', exact=True).fill(record_id)
        reviewer.get_by_role('button', name='ค้นหา', exact=True).last.click()
        review = reviewer.get_by_role('row').filter(has=reviewer.get_by_role('cell', name=record_id, exact=True)).last
        review.get_by_role('button').click()
        expect(reviewer.get_by_text(name, exact=True)).to_be_visible()
        reviewer.get_by_role('button', name='อนุมัติการเผยแพร่').click()
        expect(reviewer.get_by_text('บันทึกแล้ว', exact=True)).to_be_visible()
        result = owner.request.get(ORIGIN + '/api/v1/admin-center/lists/services', params={'q': token, 'status': 'published'})
        assert result.json()['rows'][0]['price'] == 1250

        customer.goto(ORIGIN + '/v4/th/admin')
        expect(customer.get_by_role('alert').last).to_be_visible()
        expect(admin_menu(customer, 'Business Dashboard')).to_have_count(0)
        assert not failures, failures
        print('PASS 22 owner menus, catalog editor, independent reviewer, denied customer, mobile layout, aggregate CSV')


if __name__ == '__main__':
    main()
