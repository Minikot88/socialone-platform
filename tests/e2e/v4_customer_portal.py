"""Desktop and mobile Customer Portal through Chrome, FastAPI, SMTP and PostgreSQL."""
import csv
import os
import re
from email import policy
from email.parser import BytesParser
from io import StringIO
from pathlib import Path
from queue import Queue
from socketserver import StreamRequestHandler, TCPServer
from threading import Thread
from uuid import uuid4

import httpx
from playwright.sync_api import expect, sync_playwright
from v4_marketplace import URL, get, post

ROOT = Path(__file__).resolve().parents[2]
IMAGES = ROOT / 'reports/private/customer-portal'


class CaptureMail(StreamRequestHandler):
    def handle(self):
        self.wfile.write(b'220 local test SMTP\r\n')
        for command in self.rfile:
            verb = command.split(maxsplit=1)[0].upper()
            if verb == b'DATA':
                self.wfile.write(b'354 end with dot\r\n')
                lines = []
                for line in self.rfile:
                    if line == b'.\r\n':
                        break
                    lines.append(line[1:] if line.startswith(b'..') else line)
                self.server.mail.put(BytesParser(policy=policy.default).parsebytes(b''.join(lines)))
            if verb == b'QUIT':
                self.wfile.write(b'221 bye\r\n')
                return
            self.wfile.write(b'250 OK\r\n')


def fixture():
    suffix = uuid4().hex[:10]
    sku = 'PORTAL-' + suffix.upper()
    product = 'Synthetic Portal Product ' + suffix
    with httpx.Client(base_url=URL, headers={'Origin': URL}) as admin:
        owner = post(admin, 'login', {'email': 'admin@local.test', 'password': 'LocalAdmin123!'})['user']
        pid = post(admin, 'shop/staff/products', {
            'sku': sku, 'name': product, 'game': 'Test', 'category': 'license', 'description': 'Synthetic fixture',
            'platform': 'Local', 'region': 'Test', 'warranty': 'Synthetic terms', 'resale_record': 'SYNTHETIC',
            'price': 1499, 'cost': 400, 'state': 'published', 'featured': False,
        }, owner['csrf'])['id']
        post(admin, f'shop/staff/products/{pid}/stock', {'codes': ['SYNTH-' + uuid4().hex for _ in range(3)]},
             owner['csrf'])
        game = post(admin, 'admin/game-fixture', {
            'code': 'PORTAL-' + suffix, 'external_id': '001', 'game_name': 'Synthetic Portal Game ' + suffix,
            'name': 'Portal test pack', 'description': 'Synthetic checkout fixture', 'cost': '2.00',
        }, owner['csrf'])['id']
        post(admin, 'admin/game-price', {'id': game, 'mode': 'fixed', 'amount': 1000, 'confirmed': True}, owner['csrf'])
        post(admin, 'admin/game-publish', {'id': game, 'publish': 1, 'note': 'Synthetic Customer Portal test'}, owner['csrf'])
    return suffix, sku, product


def auth(page, email, password):
    page.goto(URL + '/v4/en/login')
    page.get_by_label('Email', exact=True).fill(email)
    page.get_by_label('Password', exact=True).fill(password)
    page.get_by_role('button', name=re.compile(r'^sign in$', re.IGNORECASE)).click()
    expect(page.locator('main h1')).to_have_text('Dashboard')


def snapshot_checks(page):
    visual_run = os.getenv('SOCIALONE_P0_VISUAL_CAPTURE')
    if visual_run == '1':
        visual_run = 'after'
    assert not visual_run or re.fullmatch(r'after(?:-[a-z0-9]+)*', visual_run)
    visual_dir = ROOT / 'reports/private/p0-visual' / visual_run if visual_run else None
    if visual_dir:
        visual_dir.mkdir(parents=True, exist_ok=True)
    routes = {
        'dashboard': 'Dashboard', 'wallet': 'Wallet', 'deposit': 'Add credit', 'cart': 'Cart',
        'history': 'Order history', 'payments': 'Payment history', 'refunds': 'Refund history',
        'purchases': 'My purchases', 'membership': 'Member benefits', 'wishlist': 'Wishlist',
        'followed-games': 'Followed games', 'notifications': 'Notifications', 'support': 'Tickets and conversations',
        'profile': 'Profile', 'settings': 'Account settings', 'security': 'Security',
        'sessions': 'Active sessions', 'change-password': 'Change password',
    }
    axe = (ROOT / 'frontend/node_modules/axe-core/axe.min.js').read_text(encoding='utf-8')
    for width, height in [(1440, 900), (360, 800)]:
        page.set_viewport_size({'width': width, 'height': height})
        for route, heading in routes.items():
            page.goto(URL + '/v4/en/' + route)
            nav = page.get_by_role('navigation', name='My account')
            expect(nav).to_be_visible()
            expect(page.locator('.customer-main').get_by_role('heading', name=re.compile(heading, re.IGNORECASE)).first).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (route, width)
            if route in ('dashboard', 'payments', 'sessions', 'deposit'):
                page.evaluate(axe)
                violations = page.evaluate("""async () => (await axe.run({runOnly:['wcag2a','wcag2aa',
                    'wcag21aa','wcag22aa']})).violations.map(item=>[item.id, item.nodes.map(node=>node.target)])""")
                assert not violations, (route, width, violations)
            if visual_dir:
                page.screenshot(path=str(visual_dir / f'customer-{route}-{width}.png'))
            elif route in ('dashboard', 'payments', 'sessions', 'deposit'):
                page.screenshot(path=str(IMAGES / f'{route}-{width}.png'))
        print(f'PASS {len(routes)} portal menus at {width}px, 4 selected pages checked with axe', flush=True)
    for locale, direction in [('ja', 'ltr'), ('ar', 'rtl')]:
        page.goto(URL + '/v4/' + locale + '/profile')
        expect(page.locator('html')).to_have_attribute('dir', direction)
        expect(page.locator('.customer-main h1')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), locale
    print('PASS Japanese and Arabic mobile layouts, including RTL direction', flush=True)
    if visual_dir:
        capture_storefront(page, visual_dir)


def capture_storefront(customer_page, output):
    browser = customer_page.context.browser
    assert browser is not None
    with browser.new_context() as context:
        page = context.new_page()
        pages = {route or 'home': route for route in (
            '', 'games', 'services', 'shop', 'promotions', 'news', 'skins', 'events', 'help', 'faq', 'login', 'register'
        )}
        catalog = page.request.get(URL + '/api/v1/market/catalog')
        store = page.request.get(URL + '/api/v1/shop/products')
        assert catalog.ok and store.ok
        assert catalog.json()['games'] and store.json()['products']
        pages['game-detail'] = 'games/' + str(catalog.json()['games'][0]['id'])
        pages['product-detail'] = 'shop/' + store.json()['products'][0]['sku']
        for width, height in [(1440, 900), (768, 1024), (390, 844)]:
            page.set_viewport_size({'width': width, 'height': height})
            for name, route in pages.items():
                page.goto(URL + '/v4/th/' + route)
                expect(page.locator('main h1').first).to_be_visible()
                expect(page.locator('header.store-header')).to_be_visible()
                if not route:
                    expect(page.locator('.hero-artwork')).to_be_visible()
                    banner_pair = page.locator('.service-banner-pair')
                    for service in ('shop', 'services'):
                        banner = banner_pair.locator(f'a[href="/v4/th/{service}"]')
                        media = banner.locator('img')
                        copy = banner.locator('.service-banner-copy')
                        expect(copy).to_be_visible()
                        media.scroll_into_view_if_needed()
                        media.evaluate('image => image.decode()')
                        media_box, copy_box = media.bounding_box(), copy.bounding_box()
                        assert media_box and copy_box and copy_box['y'] >= media_box['y'] + media_box['height'] - 1
                    if width == 1440:
                        banner_pair.screenshot(path=str(output / 'guest-service-banners-1440.png'))
                    page.evaluate('window.scrollTo(0, 0)')
                page.evaluate('document.fonts.ready')
                page.screenshot(path=str(output / f'guest-{name}-light-{width}.png'))
        page.set_viewport_size({'width': 1440, 'height': 900})
        page.goto(URL + '/v4/th/')
        page.locator('header button.icon-button').click()
        expect(page.locator('html')).to_have_attribute('data-theme', 'dark')
        page.screenshot(path=str(output / 'guest-home-dark-1440.png'), full_page=True)
    print('Captured P0 storefront and customer screens in isolated QA', flush=True)


def main():
    if URL != 'http://127.0.0.1:18015' or os.environ.get('SOCIALONE_CONFIRM_MARKETPLACE_TEST') != '1':
        raise SystemExit('Select the isolated fixture harness')
    IMAGES.mkdir(parents=True, exist_ok=True)
    suffix, sku, product = fixture()
    email = 'portal-' + suffix + '@example.test'
    password = 'Synthetic-' + uuid4().hex
    with TCPServer(('127.0.0.1', 0), CaptureMail) as smtp, sync_playwright() as pw:
        smtp.mail = Queue()
        os.environ['SOCIALONE_RECOVERY_SMTP_PORT'] = str(smtp.server_address[1])
        worker = Thread(target=smtp.serve_forever, daemon=True)
        worker.start()
        try:
            browser = pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
            page = browser.new_page(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(URL + '/v4/en/register')
            page.get_by_label('Name', exact=True).fill('Synthetic Portal Browser')
            page.get_by_label('Email', exact=True).fill(email)
            page.get_by_label('Password', exact=True).fill(password)
            page.get_by_label('Confirm password', exact=True).fill(password)
            page.get_by_role('button', name='Create account', exact=True).click()
            expect(page.locator('main h1')).to_have_text('Dashboard')
            print('PASS browser registration and dashboard', flush=True)

            page.goto(URL + '/v4/en/profile')
            page.get_by_label('Display name').fill('Portal Browser Updated')
            page.get_by_role('button', name='Save', exact=True).click()
            expect(page.get_by_role('status').filter(has_text='Saved')).to_be_visible()
            page.goto(URL + '/v4/en/settings')
            page.get_by_label('Account language').select_option('th')
            page.get_by_role('button', name='Save', exact=True).click()
            expect(page.locator('main h1')).to_have_text('ตั้งค่าบัญชี')
            page.get_by_label('ภาษาของบัญชี').select_option('en')
            page.get_by_role('button', name='บันทึก', exact=True).click()
            expect(page.locator('main h1')).to_have_text('Account settings')
            page.goto(URL + '/v4/en/deposit')
            page.get_by_label('Amount (THB)', exact=True).fill('150')
            page.get_by_role('button', name='Add test credit', exact=True).click()
            expect(page.get_by_role('status').filter(has_text='Saved')).to_be_visible()
            page.goto(URL + '/v4/en/payments')
            page.get_by_label('Status').select_option('paid')
            page.get_by_role('button', name='Apply filters').click()
            expect(page.locator('.customer-transaction')).to_have_count(1)
            with page.expect_download() as saved:
                page.get_by_role('button', name='Download CSV statement').click()
            report = saved.value.path().read_text(encoding='utf-8-sig')
            listed = list(csv.DictReader(StringIO(report)))
            assert len(listed) == 1 and listed[0]['Amount (satang)'] == '15000'
            page.get_by_label('Search by name or reference').fill('no matching transaction')
            page.get_by_role('button', name='Apply filters').click()
            expect(page.locator('.customer-transaction')).to_have_count(0)
            page.get_by_role('button', name='Clear filters').click()
            expect(page.locator('.customer-transaction')).to_have_count(1)
            print('PASS profile, Thai/English preference, Test Wallet deposit, filters and CSV', flush=True)

            with httpx.Client(base_url=URL, headers={'Origin': URL}) as account:
                identity = post(account, 'login', {'email': email, 'password': password})['user']
                pid = next(item['id'] for item in get(account, 'shop/products')['products'] if item['sku'] == sku)
                post(account, f'shop/products/{pid}/wishlist', {'enabled': True}, identity['csrf'])
                post(account, f'shop/cart/{pid}', {'quantity': 1}, identity['csrf'])
            page.goto(URL + '/v4/en/wishlist')
            expect(page.get_by_role('link', name=product)).to_be_visible()
            page.get_by_role('button', name='Remove', exact=True).click()
            expect(page.locator('.customer-main').get_by_text('No records found')).to_be_visible()
            page.goto(URL + '/v4/th/cart')
            page.get_by_role('button', name='ตรวจราคาตะกร้า').click()
            page.get_by_role('button', name='พักสต็อก 5 นาที').click()
            page.get_by_role('button', name='ยืนยันชำระตะกร้า').click()
            expect(page.get_by_text('ชำระด้วยเครดิตทดลองสำเร็จ ใบรายการ #', exact=False)).to_be_visible()
            page.goto(URL + '/v4/th/purchases')
            page.get_by_role('button', name='แสดงรหัสที่ซื้อ').click()
            expect(page.locator('.delivery-code')).to_contain_text('SYNTH-')
            page.get_by_role('button', name='ซ่อนรหัส').click()
            expect(page.locator('.delivery-code')).to_have_count(0)
            page.get_by_role('button', name='ขอคืนเครดิตตามเงื่อนไขรับประกัน').click()
            page.get_by_label('เหตุผลขอคืนเครดิต').fill('Synthetic customer warranty request')
            page.get_by_role('button', name='ส่งคำขอคืนเครดิต').click()
            page.goto(URL + '/v4/en/refunds')
            expect(page.locator('.customer-transaction')).to_contain_text(product)
            page.goto(URL + '/v4/en/history')
            page.get_by_role('link', name='View status and details').click()
            expect(page.get_by_role('heading', name='Status timeline')).to_be_visible()
            page.get_by_role('button', name='Refresh status').click()
            page.get_by_role('link', name='Contact support about this order').click()
            expect(page.get_by_label('Related order type')).to_have_value('shop')
            page.get_by_label('Ticket subject').fill('Synthetic support case')
            page.get_by_label('Ticket message').fill('Request for help with my order')
            page.get_by_role('button', name='Create ticket').click()
            page.get_by_role('button', name=re.compile('Synthetic support case')).click()
            expect(page.get_by_text('Request for help with my order', exact=True)).to_be_visible()
            print('PASS wishlist removal, cart review/hold/payment, product reveal/hide/refund, timeline and linked support', flush=True)

            page.goto(URL + '/v4/en/followed-games')
            selector = page.locator('.customer-main select')
            selector.select_option(index=1)
            page.get_by_role('button', name='Follow', exact=True).click()
            page.get_by_role('button', name='Unfollow', exact=True).click()
            expect(page.locator('.customer-main').get_by_text('No records found')).to_be_visible()
            page.goto(URL + '/v4/en/membership')
            page.get_by_role('button', name='Daily check-in').click()
            expect(page.get_by_role('button', name='Checked in today')).to_be_disabled()
            page.goto(URL + '/v4/en/sessions')
            page.get_by_role('button', name='Sign out session', exact=True).click()
            expect(page.get_by_role('button', name='Sign out all other sessions')).to_be_disabled()
            print('PASS follow/unfollow, membership check-in and session revocation', flush=True)

            page.goto(URL + '/v4/th/games')
            page.get_by_role('button', name='เลือก Synthetic Portal Game ' + suffix, exact=True).click()
            page.get_by_label('UID ผู้เล่น').fill('0001234')
            page.get_by_role('button', name='ตรวจสอบรายการ').click()
            page.get_by_role('button', name='ยืนยันด้วย TEST WALLET').click()
            page.get_by_role('link', name='ดูประวัติ', exact=True).click()
            page.locator('article').filter(has_text='Synthetic Portal Game ' + suffix).get_by_role('link').click()
            expect(page).to_have_url(re.compile(r'/history/game/\d+$'))
            game_reference = page.url.rsplit('/', 1)[1]
            expect(page.locator('.customer-main h1')).to_have_text('Synthetic Portal Game ' + suffix + ' · Portal test pack')
            expect(page.get_by_text('UID 0001234', exact=True)).to_be_visible()
            expect(page.get_by_role('heading', name='ลำดับสถานะ')).to_be_visible()
            expect(page.locator('.customer-list li')).to_have_count(1)
            expect(page.locator('.customer-list li').first).to_contain_text('รอดำเนินการ')
            game_support = page.get_by_role('link', name='ส่งคำร้องเกี่ยวกับรายการนี้').get_attribute('href')
            assert f'kind=game&order={game_reference}' in game_support
            with page.expect_download() as saved:
                page.get_by_role('link', name='ดาวน์โหลดใบสรุป CSV').click()
            game_rows = list(csv.DictReader(StringIO(saved.value.path().read_text(encoding='utf-8-sig'))))
            assert len(game_rows) == 1 and game_rows[0]['Reference'] == game_reference
            assert game_rows[0]['Type'] == 'game' and game_rows[0]['Status'] == 'pending'
            page.get_by_role('button', name='ตรวจสถานะล่าสุด').click()
            expect(page.locator('.customer-list li').first).to_contain_text('รอดำเนินการ')

            page.goto(URL + '/v4/th/service-simulation')
            page.get_by_role('button', name='ตรวจราคาและสั่งแบบจำลอง').first.click()
            page.get_by_label('URL เป้าหมาย', exact=True).fill('https://example.test/portal/1')
            page.get_by_role('button', name='เพิ่ม URL ในชุดคำสั่ง').click()
            page.get_by_label('URL เป้าหมาย 2', exact=True).fill('https://example.test/portal/2')
            page.get_by_role('button', name='ยืนยันและใช้ TEST WALLET').click()
            page.get_by_role('link', name='ดูประวัติบริการ', exact=True).click()
            expect(page.locator('.customer-transaction')).to_have_count(2)
            page.locator('.customer-transaction').first.get_by_role('link').click()
            expect(page).to_have_url(re.compile(r'/history/social/\d+$'))
            social_reference = page.url.rsplit('/', 1)[1]
            expect(page.locator('.customer-main h1')).to_be_visible()
            social_target = page.get_by_text(re.compile(r'https://example\.test/portal/[12]')).inner_text()
            assert social_target in ('https://example.test/portal/1', 'https://example.test/portal/2')
            expect(page.get_by_role('heading', name='ลำดับสถานะ')).to_be_visible()
            expect(page.locator('.customer-list li').first).to_contain_text('รอดำเนินการ')
            social_support = page.get_by_role('link', name='ส่งคำร้องเกี่ยวกับรายการนี้').get_attribute('href')
            assert f'kind=social&order={social_reference}' in social_support
            page.get_by_role('button', name='ยกเลิกรายการทดลอง', exact=True).click()
            page.get_by_role('button', name='ยกเลิกรายการทดลอง', exact=True).click()
            expect(page.locator('.customer-status')).to_have_text('ยกเลิกแล้ว')
            expect(page.locator('.customer-list li').last).to_contain_text('ยกเลิกแล้ว')
            with page.expect_download() as saved:
                page.get_by_role('link', name='ดาวน์โหลดใบสรุป CSV').click()
            social_rows = list(csv.DictReader(StringIO(saved.value.path().read_text(encoding='utf-8-sig'))))
            assert len(social_rows) == 1 and social_rows[0]['Reference'] == social_reference
            assert social_rows[0]['Type'] == 'social' and social_rows[0]['Status'] == 'cancelled'

            page.goto(URL + '/v4/en/notifications')
            page.get_by_role('button', name='Mark as read', exact=True).first.click()
            page.get_by_role('button', name='Mark all as read', exact=True).click()
            expect(page.get_by_role('button', name='Mark all as read', exact=True)).to_be_disabled()
            page.get_by_role('checkbox', name='Promotions', exact=True).uncheck()
            page.get_by_role('button', name='Save', exact=True).click()
            expect(page.get_by_text('Preferences saved', exact=True)).to_be_visible()
            print('PASS game/Social order details, UID/target, timelines, scoped CSV/support, TEST cancellation, notification read and preferences', flush=True)

            snapshot_checks(page)
            page.set_viewport_size({'width': 1440, 'height': 900})
            page.goto(URL + '/v4/en/change-password')
            next_password = 'Changed-' + uuid4().hex
            page.get_by_label('Current password', exact=True).fill(password)
            page.get_by_label('New password', exact=True).fill(next_password)
            page.get_by_label('Confirm new password', exact=True).fill(next_password)
            page.get_by_role('button', name='Change password', exact=True).click()
            expect(page.get_by_text('Password updated. Sign in again.')).to_be_visible()
            auth(page, email, next_password)
            page.locator('header details.header-account > summary').press('Enter')
            account_menu = page.get_by_role('navigation', name='Account menu', exact=True)
            expect(account_menu).to_be_visible()
            account_menu.get_by_role('button', name=re.compile('^sign out$|^log out$', re.IGNORECASE)).click()
            page.goto(URL + '/v4/en/recovery')
            page.get_by_label('Email').fill(email)
            page.get_by_role('button', name='Send reset link').click()
            expect(page.get_by_text('If an active account exists', exact=False)).to_be_visible()
            email_message = smtp.mail.get(timeout=10)
            link = re.search(re.escape(URL) + r'/v4/en/recovery#[\w-]{43}', email_message.get_content())[0]
            page.goto(link)
            expect(page.get_by_role('heading', name='Set new password')).to_be_visible()
            reset_password = 'Reset-' + uuid4().hex
            page.get_by_label('New password', exact=True).fill(reset_password)
            page.get_by_label('Confirm new password', exact=True).fill(reset_password)
            page.get_by_role('button', name='Set new password', exact=True).click()
            expect(page.get_by_text('Password updated. Sign in again.')).to_be_visible()
            auth(page, email, reset_password)
            assert not errors, errors
            browser.close()
            print('PASS browser password change, logout and recovery via local SMTP', flush=True)
        finally:
            smtp.shutdown()
            worker.join(timeout=3)


if __name__ == '__main__':
    main()
