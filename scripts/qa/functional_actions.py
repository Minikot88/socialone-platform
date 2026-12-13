"""End-to-end actions for newly created QA fixtures only. No payment or provider requests."""
import argparse
import csv
import hashlib
import io
import json
import os
import re
import traceback
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from app.database.connection import build_engine
from PIL import Image
from playwright.sync_api import sync_playwright
from sqlalchemy import text

from scripts.qa_runtime import ORIGIN, inspect_database, verify_launcher
from tests.e2e.responsive_portal import identities

PROFILE = '/api/v1/profile'
PREFS = '/api/v1/market/preferences'
LOCALE = '/api/v1/market/account/locale'
TICKETS = '/api/v1/market/support/tickets'
ROOT = ORIGIN + '/v4/en/'


def exercise(browser, role, actor, engine, rows, file):
    uid, email, password = actor
    ctx = browser.new_context(accept_downloads=True, service_workers='block')
    login = ctx.request.post(ORIGIN + '/api/v1/login', headers={'Origin': ORIGIN},
                             data={'email': email, 'password': password}, max_redirects=0)
    assert login.ok and login.json()['user']['role'] == role and login.headers['x-socialone-fixtures'] == '1'
    writes = []

    def restrict(r):
        req = r.request
        if req.url.startswith(ORIGIN + '/'):
            if req.method == 'GET':
                return r.continue_()
            if role == 'customer' and req.method == 'POST' and req.url in (ORIGIN + PROFILE, ORIGIN + TICKETS, ORIGIN + PREFS, ORIGIN + LOCALE):
                writes.append(urlsplit(req.url).path)
                return r.continue_()
        r.abort()

    ctx.route('**/*', restrict)
    page = ctx.new_page()
    page.set_default_timeout(8000)

    def record(action, expected, actual, api, db, good, state='Success'):
        rows.append({'role': role, 'route': page.url.removeprefix(ORIGIN), 'component': page.url.split('/')[-1],
                         'action': action, 'expected': expected, 'actual': str(actual), 'api': api, 'db': db,
                         'status': 'PASS' if good else 'FAIL', 'state': state, 'evidence': file.as_posix() + '#' + str(len(rows)+1)})
        file.write_text(json.dumps(rows, indent=2), encoding='utf8')

    def goto(path):
        res = page.goto(ROOT + path, wait_until='domcontentloaded')
        assert res.ok and hashlib.sha256(res.body()).digest() == hashlib.sha256(Path('frontend/dist/index.html').read_bytes()).digest()
        page.locator('.header-account summary').wait_for()

    def sql(query):
        with engine.connect() as db:
            return db.scalar(text(query), {'uid': uid})

    def profile():
        goto('profile')
        field = page.locator('main input[autocomplete=name]')
        form = page.locator('main form.customer-account-panel')
        field.fill('x')
        form.locator('button').click()
        record('Submit one-letter name', 'Native validation prevents POST', f'POST count {writes.count(PROFILE)}',
               PROFILE, 'No submitted write', not writes and not field.evaluate('e=>e.validity.valid'), 'Invalid Input')
        field.fill('Functional QA')
        with page.expect_response(ORIGIN + PROFILE) as res:
            form.evaluate('f=>{f.requestSubmit();f.requestSubmit()}')
        page.locator('.customer-main [role=status]').first.wait_for()
        saved = sql('SELECT name FROM users WHERE id=:uid') == 'Functional QA'
        record('Submit form twice in same event loop', 'One POST and one saved name',
               f'HTTP {res.value.status}, POST count {writes.count(PROFILE)}, persisted={saved}', 'POST ' + PROFILE,
               'Checked users.name by synthetic user ID', saved and res.value.ok and writes.count(PROFILE)==1, 'Duplicate Request')
        page.reload()
        field.wait_for()
        record('Reload saved profile', 'Saved name survives reload', 'Name matches=' + str(field.input_value() == 'Functional QA'),
               'GET /api/v1/me', 'Re-read bound user', field.input_value() == 'Functional QA')

    def support():
        goto('support')
        form = page.locator('main form').filter(has=page.locator('input[type=file]')).first
        form.locator('input[required]').first.fill('Functional QA attachment')
        form.locator('textarea').fill('Synthetic QA ticket')
        image = io.BytesIO()
        Image.new('RGB', (12, 12), 'blue').save(image, 'PNG')
        form.locator('input[type=file]').set_input_files({'name': 'sample.png', 'mimeType': 'image/png', 'buffer': image.getvalue()})
        with page.expect_response(lambda r: r.url == ORIGIN + TICKETS and r.request.method == 'POST') as res:
            form.locator('button.primary').click()
        count = sql('SELECT count(*) FROM tickets t JOIN ticket_attachments a ON t.id=a.ticket_id WHERE t.user_id=:uid')
        record('Submit support ticket with PNG', 'Ticket and attachment persisted',
               f'HTTP {res.value.status}, joined rows={count}', 'POST ' + TICKETS,
               'Read tickets joined with ticket_attachments for synthetic user', count == 1 and res.value.ok)
        with page.expect_download() as download:
            page.locator('main a[download]').first.click()
        data = download.value.path().read_bytes()
        stored = sql('SELECT a.content FROM tickets t JOIN ticket_attachments a ON t.id=a.ticket_id WHERE t.user_id=:uid')
        record('Download attachment', 'Downloaded bytes equal stored PNG', f'PNG bytes={len(data)}, matches={stored==data}',
               'GET ' + TICKETS + '/{id}/attachments/{file}', 'Compared ticket_attachments.content',
               data.startswith(b'\x89PNG') and stored == data)

    def export():
        admin = role == 'admin'
        goto('admin?section=reports' if admin else 'history')
        if admin:
            button = page.locator('.analytics-center button[data-testid="export-csv"]')
            button.wait_for(state='visible')
            with page.expect_response(lambda r: urlsplit(r.url).path == '/api/v1/analytics/operations'
                                      and parse_qs(urlsplit(r.url).query).get('format') == ['csv']) as response, \
                 page.expect_download() as event:
                button.click()
        else:
            button = page.locator('main button:has(svg.lucide-download)').first
            with page.expect_download() as event:
                button.click()
        data = event.value.path().read_bytes().decode('utf-8-sig')
        header = next(csv.reader(io.StringIO(data)))
        valid_header = (header == ['period', 'start_date', 'end_date', 'market', 'metric', 'value', 'item']
                        if admin else len(header) > 1)
        record('Download CSV', 'CSV with header and valid columns', f'CSV header columns={len(header)}',
               'GET /api/v1/analytics/operations?format=csv' if admin else 'GET customer statement',
               'Read only', event.value.suggested_filename.endswith('.csv') and valid_header
               and (not admin or response.value.headers.get('x-socialone-data-class') == 'QA_FIXTURE'))

    def reporting():
        goto('admin?section=reports')
        panel = page.locator('.analytics-center')
        panel.wait_for(state='visible')
        form = panel.locator('form[data-testid="date-range-form"]')
        dates = form.locator('input[type=date]')
        apply = form.locator('button[type=submit]')
        dates.nth(0).fill('2026-01-02')
        dates.nth(1).fill('2026-01-01')
        invalid = bool(panel.locator('[role=alert]').inner_text()) and apply.is_disabled()
        record('Reject reversed analytics date range', 'Validation alert and no enabled submit',
               f'alert={invalid}, submit_disabled={apply.is_disabled()}', 'No request dispatched',
               'Read only', invalid, 'Invalid Input')

        dates.nth(0).fill('2099-01-01')
        dates.nth(1).fill('2099-01-01')
        form.locator('select[data-testid="market-filter"]').select_option('shop')
        form.locator('input[data-testid="compare-enabled"]').check()
        dates.nth(2).fill('2098-12-31')
        dates.nth(3).fill('2098-12-31')
        expected_query = {
            'start_date': ['2099-01-01'], 'end_date': ['2099-01-01'], 'market': ['shop'],
            'compare_start_date': ['2098-12-31'], 'compare_end_date': ['2098-12-31'],
        }
        def analytics_query(response):
            url = urlsplit(response.url)
            query = parse_qs(url.query)
            return url.path == '/api/v1/analytics/operations' and all(
                query.get(key) == value for key, value in expected_query.items()
            )
        with page.expect_response(analytics_query) as response:
            apply.click()
        data = response.value.json()
        panel.locator('[role=status]').filter(has_text='No order data').wait_for()
        csv_button = panel.locator('button[data-testid="export-csv"]')
        with page.expect_response(lambda r: urlsplit(r.url).path == '/api/v1/analytics/operations'
                                  and parse_qs(urlsplit(r.url).query).get('format') == ['csv']) as export_response, \
             page.expect_download() as event:
            csv_button.click()
        content = event.value.path().read_bytes().decode('utf-8-sig')
        lines = list(csv.reader(io.StringIO(content)))
        valid_csv = (bool(lines) and lines[0] == ['period','start_date','end_date','market','metric','value','item']
                     and all(row[0] == 'all' and (row[4].startswith('unavailable:') or
                             (row[4] == 'source_class' and row[5] == 'QA_FIXTURE')) for row in lines[1:]))
        record('Filter, compare and export empty analytics', 'Scoped empty state and filtered comparison CSV',
               f'HTTP {response.value.status}, total={data["total_orders"]}, markets={len(data["markets"])}, CSV rows={len(lines)}',
               'GET /api/v1/analytics/operations JSON and CSV',
               f"Read only; source_class={data['source_class']}; shop orders explicitly unavailable",
               response.value.ok and data['total_orders'] == 0 and not data['markets']
               and data['comparison']['total_orders'] == 0 and data['source_class'] == 'QA_FIXTURE'
               and export_response.value.headers.get('x-socialone-data-class') == 'QA_FIXTURE' and valid_csv, 'Empty')

        goto('admin?section=customers')
        panel = page.locator('.business-admin-panel[aria-busy=false]')
        pager = panel.locator('.business-admin-pages')
        pager.locator('select').wait_for()

        def customer_page(number):
            def matches(response):
                url = urlsplit(response.url)
                params = parse_qs(url.query)
                return (url.path == '/api/v1/admin-center/lists/customers' and
                        params.get('page') == [str(number)] and params.get('size') == ['10'])
            return matches

        with page.expect_response(customer_page(1)) as first:
            pager.locator('select').select_option('10')
        first_set = {r['id'] for r in first.value.json()['rows']}
        with page.expect_response(customer_page(2)) as second:
            pager.locator('button').last.click()
        second_set = {r['id'] for r in second.value.json()['rows']}
        with page.expect_response(customer_page(1)) as previous:
            pager.locator('button').first.click()
        restored = {r['id'] for r in previous.value.json()['rows']}
        record('Change page size, next, previous', 'Different second page and original first page restored',
               f'Page sizes {len(first_set)}, {len(second_set)}, restored={restored == first_set}',
               'GET admin-center/lists/customers', 'Read only, identifiers omitted',
               len(first_set)==10 and bool(second_set) and first_set.isdisjoint(second_set) and restored==first_set)

    def assets():
        pattern = ORIGIN + '/api/v1/market/staff/assets?*'
        page.route(pattern, lambda r: r.fulfill(status=503, json={'error': 'QA simulated unavailable'}))
        goto('admin-market?tab=assets')
        panel = page.locator('.asset-manager')
        panel.locator('[role=alert]').wait_for()
        page.unroute(pattern)
        with page.expect_response(pattern) as event:
            panel.locator('.asset-actions button').last.click()
        panel.locator('[role=alert]').wait_for(state='hidden')
        panel.locator('input[type=search]').fill('qa-no-asset-match-13378055')
        empty = panel.locator('.asset-list button').count()==0
        record('Retry injected 503 and filter asset list', 'Alert clears and list filters to empty',
               f'HTTP {event.value.status}, empty={empty}', 'GET market/staff/assets (first 503 simulated)',
               'Read only. No asset publication', event.value.ok and empty, 'Error')
        panel.locator('a[href*="section=images"]').click()
        page.locator('.business-admin-panel[aria-busy=false]').wait_for()
        selected = page.locator('.business-admin-picker select').input_value()
        record('Open image review from Asset Manager', 'Images section selected', selected,
               'GET admin-center/lists/images', 'Read only', selected=='images')

    def search():
        pattern = ORIGIN + '/api/v1/market/search?*'
        page.route(pattern, lambda r: r.fulfill(status=503, json={'error':'QA simulated unavailable'}))
        goto('?q=qa-no-result-13378055')
        panel = page.locator('.storefront-search-results')
        panel.locator('[role=alert]').wait_for()
        page.unroute(pattern)
        with page.expect_response(pattern) as event:
            panel.locator('[role=alert] button').click()
        panel.locator('[role=status]').wait_for()
        total = event.value.json()['total']
        record('Search, inject 503 and retry', 'Retry renders empty state for zero matches',
               f'HTTP {event.value.status}, total={total}', 'GET market/search', 'Read only',
               event.value.ok and total==0 and not panel.locator('[role=alert]').count(), 'Error')

    def menu():
        goto('admin')
        nav = page.locator('.business-admin-nav button')
        nav.first.wait_for()
        for i in range(nav.count()):
            nav.nth(i).click()
            page.wait_for_timeout(140)
            control = page.locator('.business-admin-picker select').input_value()
            if control in ('website', 'studio', 'business', 'merchandising', 'operations', 'sources'):
                selectors = {'website': '.website-form', 'studio': '.studio-form', 'business': '.business-settings',
                             'merchandising':'#market-manager-title', 'operations':'#provider-operations-title', 'sources':'.source-summary'}
                page.locator(selectors[control]).wait_for()
            elif control == 'reports':
                page.locator('.analytics-center[aria-busy=false]').wait_for()
            elif control == 'system':
                page.locator('[data-test=system-monitor][aria-busy=false]').wait_for()
            else:
                page.locator('.business-admin-panel[aria-busy=false]').wait_for()
            active = nav.nth(i).get_attribute('aria-current') == 'page'
            section = page.locator('.business-admin-picker select').input_value()
            record(f'Click sidebar item {i+1}', 'Current button, section and URL agree',
                   f'current={active} section={section}', 'GET /api/v1/admin-center',
                   'Navigation', active and 'section=' + section in page.url)
        goto('admin-market')
        tabs = page.locator('.admin-tabs button')
        tabs.first.wait_for()
        for i in range(tabs.count()):
            tabs.nth(i).click()
            page.wait_for_timeout(160)
            pressed = tabs.nth(i).get_attribute('aria-pressed')
            record(f'Click workspace tab {i+1}', 'Exclusive selection', f'aria-pressed={pressed}',
                   'Local tab state', 'Navigation', pressed == 'true' and page.locator('.admin-tabs [aria-pressed=true]').count()==1)

    def preferences():
        goto('notifications')
        form = page.locator('main form').filter(has=page.locator('input[type=checkbox]')).first
        choice = form.locator('input[type=checkbox]').first
        choice.wait_for()
        choice.click()
        desired = choice.is_checked()
        with page.expect_response(lambda r: r.request.method == 'POST' and r.url == ORIGIN + PREFS) as event:
            form.locator('button').click()
        form.locator('[role=status]').wait_for()
        saved = sql('SELECT game_updates FROM market_preferences WHERE user_id=:uid')
        page.reload()
        choice.wait_for()
        record('Toggle game updates, save and reload', 'Database and reloaded checkbox agree',
               f'HTTP {event.value.status}, requested={desired}, stored={saved}, reloaded={choice.is_checked()}',
               'POST and GET ' + PREFS, 'Checked market_preferences.game_updates',
               event.value.ok and desired == saved == choice.is_checked())

    def language():
        goto('dashboard')
        page.locator('.language-control > button:visible').first.click()
        page.locator('.language-picker input').fill('th')
        with page.expect_response(lambda r: r.request.method == 'POST' and r.url == ORIGIN + LOCALE) as event:
            page.locator('.language-list bdi[lang=th]').click()
        page.wait_for_url('**/th/dashboard')
        saved = sql('SELECT locale FROM account_locales WHERE user_id=:uid')
        record('Search language picker and select Thai', 'Picker closes and account locale persists',
               f'HTTP {event.value.status}, stored={saved}', 'POST ' + LOCALE,
               'Checked account_locales.locale', saved == 'th' and not page.locator('.language-picker').count())

    def cart():
        pattern = ORIGIN + '/api/v1/shop/cart'
        held = []
        page.route(pattern, lambda route: held.append(route))
        goto('cart')
        panel = page.locator('.cart-panel')
        panel.locator('[data-test=cart-load-status]').wait_for()
        empty = panel.get_by_text('Your cart is empty', exact=True)
        record('Delay cart read', 'Loading without false empty state', f'empty={empty.is_visible()}',
               'GET /api/v1/shop/cart', 'Held before dispatch', not empty.is_visible(), 'Loading')
        for request in held:
            request.fulfill(status=503, json={'error': 'QA simulated temporary failure'})
        panel.locator('[role=alert]').wait_for()
        record('Simulate cart read failure', 'Error without false empty state', f'empty={empty.is_visible()}',
               'GET /api/v1/shop/cart (injected 503)', 'No DB access', not empty.is_visible(), 'Error')
        page.unroute(pattern)
        with page.expect_response(pattern) as read:
            goto('cart')
        empty.wait_for()
        record('Reload fresh cart', 'Empty after a successful read', f'HTTP {read.value.status}, empty visible',
               'GET /api/v1/shop/cart', 'New fixture has no items', read.value.ok, 'Empty')

    def provider():
        pattern = ORIGIN + '/api/v1/market/staff/social-provider'
        catalog = ORIGIN + '/api/v1/admin/game-catalog'
        page.route(pattern, lambda r: r.fulfill(status=503, json={'error': 'QA simulated unavailable'}))
        with page.expect_response(catalog) as req:
            goto('admin-market?tab=providers')
        panel = page.locator('[data-admin-panel=providers]')
        retry = panel.locator('[data-test=retry-catalog]')
        retry.wait_for()
        count = panel.locator('details .button-row button').count()
        record('Simulate provider status failure', 'Catalog is still available', f'HTTP {req.value.status}, buttons={count}',
               'GET /api/v1/admin/game-catalog; injected provider 503', 'QA game packages read only',
               req.value.ok and count > 0, 'Error')
        page.unroute(pattern)
        with page.expect_response(pattern) as req:
            retry.click()
        retry.wait_for(state='hidden')
        record('Retry status read', 'Read succeeds and retry clears', f'HTTP {req.value.status}',
               'GET /api/v1/market/staff/social-provider', 'Local status only. No provider sync', req.value.ok)

    def shortcuts():
        targets = ['profile', 'membership', 'wallet', 'history', 'payments', 'notifications',
                   'games', 'services', 'shop', 'game-accounts', 'offers/gear', 'offers/membership', 'deposit']
        for target in targets:
            goto('dashboard')
            source = page.locator(f'.customer-dashboard a[href="/v4/en/{target}"]').first
            source.click()
            page.wait_for_url(ROOT + target)
            page.locator('main h1').first.wait_for()
            record('Dashboard shortcut to ' + target, 'Requested page opens with heading for logged-in user',
                   'Destination /' + target, 'GET customer/dashboard and router navigation',
                   'Read only', page.url == ROOT + target and not page.locator('.login-panel form').count())
            if target == 'membership':
                panels = page.locator('.customer-main .customer-account-panel')
                panels.nth(1).locator('a[href$="/cart"]').wait_for()
                record('View membership benefits', 'Check-in control, referral code, coupons section and cart link',
                       'Two benefit panels rendered', 'GET market/account/benefits', 'Read only',
                       panels.first.locator('button').is_visible() and bool(panels.nth(1).locator('strong').inner_text())
                       and panels.nth(1).locator('h2').is_visible())

    def history_filters():
        for route, category in [('history', 'orders'), ('wallet', 'wallet'), ('payments', 'payments')]:
            endpoint = ORIGIN + '/api/v1/customer/history/' + category
            with page.expect_response(endpoint + '?*') as first:
                goto(route)
            form = page.locator('form.customer-history-filters')
            field = form.locator('input[type=search]')
            field.fill('qa-no-result-13378055')
            with page.expect_response(endpoint + '?*qa-no-result-13378055*') as match:
                form.locator('button.primary').click()
            page.locator('.customer-history-empty').wait_for()
            record('Apply unmatched ' + category + ' search', 'No matches and visible empty result',
                   f'Initial HTTP {first.value.status}, filtered HTTP {match.value.status}', 'GET ' + endpoint,
                   'Read only', first.value.ok and match.value.json()['items'] == [] and
                   (category != 'wallet' or page.locator('.customer-wallet-summary').is_visible()), 'Empty')
            field.fill('unapplied')
            with page.expect_response(endpoint + '/statement?*') as export_result, page.expect_download() as download:
                form.locator('button:has(svg.lucide-download)').click()
            data = download.value.path().read_bytes().decode('utf-8-sig')
            lines = list(csv.reader(io.StringIO(data)))
            applied = parse_qs(urlsplit(export_result.value.url).query)
            record('Export filtered ' + category, 'CSV uses applied filters and has only a header',
                   f'CSV rows with header={len(lines)}', 'GET ' + endpoint + '/statement',
                   'Read only', applied.get('q') == ['qa-no-result-13378055'] and len(lines)==1 and len(lines[0])>1)
            with page.expect_response(endpoint + '?*') as cleared:
                form.locator('.customer-filter-actions button').nth(1).click()
            record('Clear ' + category + ' filters', 'Input and query reset', f'HTTP {cleared.value.status}',
                   'GET ' + endpoint, 'Read only', cleared.value.ok and not field.input_value()
                   and 'q' not in parse_qs(urlsplit(cleared.value.url).query))

    def system_status():
        with page.expect_response(ORIGIN + '/api/v1/admin-center/system/status') as status:
            goto('admin?section=system')
        data = status.value.json()
        panel = page.locator('[data-test=system-monitor][aria-busy=false]')
        panel.get_by_text(data['revision'], exact=True).first.wait_for()
        expected_revision = verify_launcher()['revision']
        metadata = panel.locator('.admin-system-metadata').inner_text().casefold()
        database_visible = 'postgres' in metadata
        mode_visible = data['mode'].casefold() in metadata
        record('Compare system status fields', 'Database, live revision and mode match rendered status',
               f'HTTP {status.value.status}, revision={data["revision"]}, mode={data["mode"]}, '
               f'database_label_visible={database_visible}', 'GET admin-center/system/status',
               'Read only; API and rendered status contain no connection details',
               data['revision'] == expected_revision and data['database'] == 'postgresql'
               and 'imported' in data and database_visible and mode_visible
               and data['revision'] in metadata)

    def timeout():
        held = []
        pattern = ORIGIN + '/api/v1/market/account/benefits'
        page.route(pattern, lambda r: held.append(r))
        goto('membership')
        page.wait_for_timeout(350)
        loading = page.locator('.customer-main [role=status]').is_visible()
        record('Delay membership GET', 'Loading announced while pending', f'loading={loading}',
               'GET ' + pattern, 'Held before dispatch', loading and bool(held), 'Loading')
        alert = page.locator('.customer-main [role=alert]')
        alert.wait_for(timeout=20000)
        page.unroute(pattern)
        with page.expect_response(pattern) as res:
            page.locator('.customer-main button').last.click()
        alert.wait_for(state='hidden')
        record('Wait for real 15s client timeout then click retry', 'Alert, successful GET and alert clears',
               f'Retry HTTP {res.value.status}', 'GET ' + pattern, 'Initial request held. Retry fetched QA benefits',
               res.value.ok and not alert.is_visible(), 'Timeout')

    for check in ([profile, support, export, preferences, cart, timeout, shortcuts, history_filters, language]
                  if role == 'customer' else [export, menu, provider, reporting, assets, system_status]):
        try:
            check()
        except Exception as exc:  # noqa: BLE001 - sanitize browser exceptions and record per-case failure
            record(check.__name__, 'Complete UI assertions', type(exc).__name__ + ' at line ' +
                   str(traceback.extract_tb(exc.__traceback__, limit=2)[-1].lineno),
                   'See harness', 'Not fully verified', False, 'Error')
    ctx.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--run-id', required=True)
    run = parser.parse_args().run_id
    if not __debug__ or not re.fullmatch('[a-z0-9-]{2,63}', run) or ORIGIN != 'http://127.0.0.1:18015':
        raise RuntimeError('QA only')
    proof = verify_launcher()
    engine = build_engine()
    assert all(proof[k] == v for k, v in inspect_database(engine).items())
    out = Path('reports/private') / run
    out.mkdir(exist_ok=False)
    os.environ['PLAYWRIGHT_BROWSERS_PATH'] = str(Path('.local-tools/parallel-playwright-browsers').resolve())
    rows = []
    with sync_playwright() as p, identities(engine) as actors:
        browser = p.chromium.launch()
        for role, actor in actors.items():
            exercise(browser, role, actor, engine, rows, out/'actions.json')
        browser.close()
    assert verify_launcher() == proof
    engine.dispose()
    (out/'verified.json').write_text(json.dumps({'instance': proof['instance'], 'revision': proof['revision'],
        'index': hashlib.sha256(Path('frontend/dist/index.html').read_bytes()).hexdigest()}), encoding='utf8')
    bad = [(r['action'], r['actual']) for r in rows if r['status'] != 'PASS']
    print(len(rows), 'exceptions', bad)
    return int(bool(bad))


if __name__ == '__main__':
    raise SystemExit(main())
