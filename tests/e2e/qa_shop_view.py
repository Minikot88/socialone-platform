"""Read-only responsive checks for the draft visible during the guarded QA exercise."""

from collections import Counter
from functools import partial
from urllib.parse import urlsplit

from playwright.sync_api import Error as PlaywrightError
from playwright.sync_api import expect

from scripts.qa.global_responsive import (
    ALLOW_READ,
    CLS_SETUP,
    CORE,
    EXPECTED_401,
    SETTLE,
    add_issue,
    collect_images,
    keyboard,
    scan,
    screenshot,
)
from scripts.qa_runtime import ORIGIN

SHOP_NAME = 'ตัวอย่างใน QA · ไลเซนส์ Nova Arena สำหรับพีซี'
SHOP_DESCRIPTION = 'รายการจำลองสำหรับตรวจหน้ารายละเอียดเกมใน QA เท่านั้น ไม่มีรหัสหรือสินค้าให้ซื้อ'
SHOP_API = ORIGIN + '/api/v1/shop/products'
SNAPSHOT_API = ORIGIN + '/api/v1/market/render-snapshot'
TIMEOUT_MS = 9000


def restrict_reads(resources):
    def handle(route):
        request = route.request
        if request.url.startswith(ORIGIN + '/') and request.method in ALLOW_READ:
            return resources(route)
        return route.abort('blockedbyclient')

    return handle


def check_scope(context, sku, url, scoped, record):
    """Exercise and ordinary guests see different catalog projections for the same SKU."""
    for key, endpoint, params, result_key in (
        ('catalog', SHOP_API, {}, 'products'),
        ('product', SHOP_API + '/' + sku, {}, None),
        ('snapshot', SNAPSHOT_API, {'locale': 'th', 'path': 'shop/' + sku, 'source_ref': '1'}, 'detail'),
        ('exact_catalog', SNAPSHOT_API, {'locale': 'th', 'path': 'shop', 'shop_sku': sku}, 'shop'),
    ):
        response = context.request.get(endpoint, params=params, max_redirects=0, timeout=TIMEOUT_MS)
        matches = []
        policy_ok = None
        if response.ok:
            body = response.json()
            if result_key == 'products':
                items = body['products']
            elif result_key == 'shop':
                items = body['shop']['products']
            else:
                item = body['detail'] if result_key == 'detail' else body
                items = [item] if item else []
            matches = [item for item in items if item.get('sku') == sku]
            if result_key == 'detail':
                policy_ok = (
                    body['search_published'] is False and body['alternates'] == []
                    and body['seo_policy'] == {'include_in_sitemap': False, 'emit_schema': False}
                    and len(matches) == 1 and matches[0].get('is_sample') is True
                )
        expected = 200 if scoped or result_key in {'products', 'shop'} else 404
        no_stock = len(matches) == 1 and matches[0].get('stock') == 0
        fixture_profile = response.headers.get('x-socialone-fixtures') == '1'
        no_store = 'no-store' in response.headers.get('cache-control', '').lower()
        record[key] = {'status': response.status, 'matches': len(matches), 'zero_stock': no_stock,
                       'sample_and_no_index': policy_ok, 'no_store': no_store, 'fixture_profile': fixture_profile}
        if response.status != expected or len(matches) != int(scoped) or not fixture_profile:
            add_issue(record, 'exercise-catalog-scope', state=key, expected_status=expected)
        if scoped and (not no_stock or policy_ok is False or not no_store):
            add_issue(record, 'exercise-sample-boundary', state=key)

    if not scoped:
        page = context.new_page()
        response = page.goto(url, wait_until='domcontentloaded', timeout=TIMEOUT_MS)
        status = response.status if response else None
        if status == 200:
            page.wait_for_load_state('networkidle', timeout=TIMEOUT_MS)
        record['browser_document_status'] = status
        heading = page.locator('#main-content h1')
        record['browser_heading'] = heading.inner_text(timeout=TIMEOUT_MS) if heading.count() else None
        record['sample_name_visible'] = page.get_by_text(SHOP_NAME, exact=True).count() > 0
        if status == 200 and record['browser_heading'] != 'ไม่พบหน้า':
            add_issue(record, 'ordinary-guest-not-found-page')
        if status not in (200, 404) or record['sample_name_visible']:
            add_issue(record, 'exercise-guest-browser-scope')


def measure_view(page, navigate, url, folder, width, height, phase):
    record = {'issues': [], 'observations': [], 'unverified': []}
    events = Counter()
    step = 'navigation'

    def on_response(response):
        path = urlsplit(response.url).path
        if (response.status >= 400 and path.startswith('/api/')
                and (response.status != 401 or path not in EXPECTED_401)):
            events[f'api-{response.status}'] += 1

    def on_console(message):
        if message.type == 'error' and 'Failed to load resource' not in message.text:
            events['console-error'] += 1

    def on_error(_):
        events['page-error'] += 1

    def on_request(request):
        if request.method not in ALLOW_READ:
            events['blocked-write'] += 1
        if not request.url.startswith(ORIGIN + '/'):
            events['cross-origin'] += 1

    listeners = (('response', on_response), ('console', on_console), ('pageerror', on_error), ('request', on_request))
    for event, handler in listeners:
        page.on(event, handler)
    try:
        response = navigate()
        record['http_status'] = response.status if response else None
        if record['http_status'] != 200 or not response or 'text/html' not in response.headers.get('content-type', ''):
            add_issue(record, 'detail-document-status')
            return record

        step = 'render-detail-container'
        panel = page.locator('#main-content .detail-panel')
        step = 'render-product-name'
        expect(panel.get_by_role('heading', name=SHOP_NAME, exact=True)).to_be_visible(timeout=TIMEOUT_MS)
        step = 'render-description'
        expect(panel.get_by_text(SHOP_DESCRIPTION, exact=True)).to_be_visible(timeout=TIMEOUT_MS)
        step = 'render-price'
        expect(panel.locator('.detail-price')).to_be_visible(timeout=TIMEOUT_MS)
        step = 'render-guest-login'
        expect(page.locator('.header-login').first).to_be_visible(timeout=TIMEOUT_MS)
        page.wait_for_load_state('networkidle', timeout=TIMEOUT_MS)
        page.evaluate(SETTLE)
        record['same_path_after_hydration'] = page.url == url
        if not record['same_path_after_hydration']:
            add_issue(record, 'unexpected-detail-path')

        step = 'layout'
        state = page.evaluate("""() => ({lang:document.documentElement.lang, dir:document.documentElement.dir,
          theme:document.documentElement.dataset.theme || 'light', cls:window.__a21Cls})""")
        record['document'] = {key: state[key] for key in ('lang', 'dir', 'theme')}
        if record['document'] != {'lang': 'th', 'dir': 'ltr', 'theme': 'light'}:
            add_issue(record, 'locale-or-theme')
        cls = state['cls']
        record['layout_shift'] = cls['score'] if cls and cls['supported'] else None
        record['layout_shift_entries'] = cls['entries'] if cls else []
        if record['layout_shift'] is None:
            record['unverified'].append('layout-shift-api-unavailable')
        elif record['layout_shift'] > .1:
            add_issue(record, 'layout-shift', score=record['layout_shift'], maximum=.1)
        scan(page, record)
        if record['dom']['viewport'] != [width, height]:
            add_issue(record, 'css-viewport-mismatch', expected=[width, height], actual=record['dom']['viewport'])

        step = 'screenshot'
        name = f'shop-detail-th-light-{width}x{height}-{phase}.png'
        screenshot(page, folder / name)
        record['screenshot'] = name
        step = 'keyboard-and-geometry'
        collect_images(page, record)
        keyboard(page, record)
        page.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)')
        scan(page, record, 'page-end', quick=True, atPageEnd=True)
        page.evaluate('window.scrollTo(0, 0)')
    except (AssertionError, KeyError, OSError, PlaywrightError, TypeError, ValueError) as error:
        add_issue(record, 'runner-step-error', state=step, error_type=type(error).__name__)
    finally:
        # The skip link can add a fragment. Retest the same bare URL on reload.
        if page.url == url + '#main-content':
            page.evaluate('history.replaceState(history.state, "", location.pathname + location.search)')
        for event, handler in listeners:
            page.remove_listener(event, handler)
        if events.pop('cross-origin', 0):
            record['unverified'].append('external-resources-blocked-by-qa')
        if events:
            add_issue(record, 'browser-events', counts=dict(events))
        record['status'] = 'FAIL' if record['issues'] else 'NOT_VERIFIED' if record['unverified'] else 'PASS'
    return record


def capture_shop_views(browser, resources, folder, report, ticket, sku):
    if ORIGIN != 'http://127.0.0.1:18015':
        raise RuntimeError('QA only')
    url = ORIGIN + '/v4/th/shop/' + sku
    evidence = report['shop_detail'] = {'route': 'shop/:sku', 'theme': 'light', 'locale': 'th', 'cases': []}
    settings = {'locale': 'th-TH', 'color_scheme': 'light', 'reduced_motion': 'reduce', 'service_workers': 'block'}
    scoped_headers = {'X-SocialOne-Exercise': ticket}
    for label, headers in (('exercise_guest', scoped_headers), ('ordinary_guest', {})):
        scope = evidence[label] = {'issues': []}
        try:
            with browser.new_context(**settings, extra_http_headers=headers) as context:
                context.route('**/*', restrict_reads(resources))
                check_scope(context, sku, url, bool(headers), scope)
        except (AssertionError, KeyError, OSError, PlaywrightError, TypeError, ValueError) as error:
            add_issue(scope, 'scope-check-error', error_type=type(error).__name__)
        if headers:
            for width in CORE:
                height = 844 if width <= 480 else 1024 if width <= 1024 else 900
                with browser.new_context(**settings, extra_http_headers=headers,
                                         viewport={'width': width, 'height': height}) as context:
                    context.route('**/*', restrict_reads(resources))
                    context.add_init_script("""localStorage.setItem('socialone-display-preferences', 'allow');
                        localStorage.setItem('socialone-theme', 'light');""")
                    context.add_init_script('(' + CLS_SETUP + ')()')
                    page = context.new_page()
                    page.set_default_timeout(TIMEOUT_MS)
                    direct = measure_view(page, partial(page.goto, url, wait_until='domcontentloaded'),
                                          url, folder, width, height, 'direct')
                    reload = measure_view(page, partial(page.reload, wait_until='domcontentloaded'),
                                          url, folder, width, height, 'reload')
                    phases = {direct['status'], reload['status']}
                    status = 'FAIL' if 'FAIL' in phases else 'NOT_VERIFIED' if 'NOT_VERIFIED' in phases else 'PASS'
                    evidence['cases'].append({'width': width, 'height': height, 'status': status,
                                              'direct': direct, 'reload': reload})
    evidence['counts'] = dict(Counter(case['status'] for case in evidence['cases']))
    if evidence['counts'] != {'PASS': len(CORE)} or any(
        evidence[label]['issues'] for label in ('exercise_guest', 'ordinary_guest')
    ):
        raise AssertionError('QA shop-detail coverage or fixture visibility failed')
