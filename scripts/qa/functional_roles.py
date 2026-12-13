"""Verify role and session behavior on 18015 with disposable QA identities."""

import argparse
import json
import os
import re
from contextlib import contextmanager
from pathlib import Path
from secrets import token_urlsafe
from uuid import uuid4

from app.database.connection import build_engine
from argon2 import PasswordHasher
from playwright.sync_api import TimeoutError as BrowserTimeout
from playwright.sync_api import sync_playwright
from sqlalchemy import text

from scripts.qa_runtime import ORIGIN, inspect_database, verify_launcher

ROOT = Path(__file__).resolve().parents[2]
PREFIX = '/v4/en/'
API = '/api/v1/'
DB = 'QA 18015 PostgreSQL revision pending identity proof, synthetic fixtures'


@contextmanager
def identities(engine):
    actors = {}
    marker = uuid4().hex
    with engine.begin() as db:
        staff_role = db.scalar(text('INSERT INTO staff_roles(name) VALUES(:name) RETURNING id'),
                               {'name': f'QA support {marker}'})
        db.execute(text("INSERT INTO role_permissions(role_id,permission) VALUES(:role,'support')"),
                   {'role': staff_role})
        for role in ('customer', 'staff'):
            password = token_urlsafe(30)
            email = f'qa-functional-{role}-{marker}@example.test'
            uid = db.scalar(text("""INSERT INTO users(email,name,password,role)
                VALUES(:email,:name,:password,'customer') RETURNING id"""),
                            {'email': email, 'name': 'QA ' + role, 'password': PasswordHasher().hash(password)})
            actors[role] = (uid, email, password)
        db.execute(text('INSERT INTO role_assignments(user_id,role_id) VALUES(:id,:role)'),
                   {'id': actors['staff'][0], 'role': staff_role})
    try:
        yield actors
    finally:
        with engine.begin() as db:
            for uid, email, _ in actors.values():
                db.execute(text('UPDATE users SET suspended=1 WHERE id=:id AND email=:email'),
                           {'id': uid, 'email': email})
                db.execute(text('DELETE FROM sessions WHERE user_id=:id'), {'id': uid})
            db.execute(text('DELETE FROM role_assignments WHERE user_id=:id AND role_id=:role'),
                       {'id': actors['staff'][0], 'role': staff_role})
            db.execute(text('DELETE FROM staff_roles WHERE id=:role'), {'role': staff_role})


def record(rows, route, component, action, role, state, expected, actual, api, status):
    rows.append({'route': PREFIX + route, 'component': component, 'action': action, 'role': role,
                 'state': state, 'expected': expected, 'actual': actual, 'api': api, 'db': DB,
                 'status': status, 'evidence': f'roles.json (case {len(rows) + 1})'})


def request(context, endpoint):
    return context.request.get(ORIGIN + API + endpoint, max_redirects=0, timeout=6000)


def new_context(browser):
    context = browser.new_context(viewport={'width': 1300, 'height': 900}, service_workers='block')

    def local_only(route):
        req = route.request
        auth_post = req.method == 'POST' and req.url in {
            ORIGIN + API + endpoint for endpoint in ('login', 'logout', 'customer/sessions/revoke')
        }
        if req.url.startswith(ORIGIN + '/') and (req.method == 'GET' or auth_post):
            route.continue_()
        else:
            route.abort()

    context.route('**/*', local_only)
    return context


def open_page(context, path):
    page = context.new_page()
    page.set_default_timeout(6500)
    response = page.goto(ORIGIN + PREFIX + path, wait_until='domcontentloaded', timeout=14000)
    if not response or response.status != 200:
        raise RuntimeError('qa_page_load_failed')
    return page


def login(context, actor, role, rows=None):
    uid, email, password = actor
    page = open_page(context, 'login')
    form = page.locator('.login-panel form')
    form.locator('input[type=email]').fill(email)
    form.locator('input[type=password]').fill(password)
    with page.expect_response(ORIGIN + API + 'login') as event:
        form.locator('button[type=submit]').click()
    response = event.value
    user = response.json().get('user') if response.ok else None
    expected = ('admin', False, ['support']) if role == 'staff' else ('customer', False, [])
    good = bool(user and user['id'] == uid and (user['role'], user['is_owner'], user['permissions']) == expected)
    if rows is not None:
        record(rows, 'login', 'Login', 'Sign in using a new synthetic identity', role, 'Success',
               'Success with the assigned role and exact permissions',
               'Assigned identity and permissions matched' if good else 'Identity check failed',
               f'POST /api/v1/login HTTP {response.status}', 'PASS' if good else 'FAIL')
    if not good:
        raise RuntimeError(f'{role}_sign_in_failed')
    page.wait_for_url(ORIGIN + PREFIX + ('admin' if role == 'staff' else 'dashboard'))
    return page


def read_gate(context, rows, route, endpoint, role, expected):
    result = request(context, endpoint)
    record(rows, route, 'API role gate', 'Read the documented view under this role', role,
           'Success' if expected == 200 else 'Permission Denied', f'HTTP {expected}',
           f'HTTP {result.status}', f'GET {API}{endpoint}', 'PASS' if result.status == expected else 'FAIL')
    return result


def guest_cases(context, rows):
    page = open_page(context, 'admin')
    page.locator('.login-panel button[type=submit]:enabled').wait_for()
    has_menu = page.locator('.business-admin').count() > 0
    record(rows, 'admin', 'Admin Center', 'Open with a fresh guest context', 'guest', 'Permission Denied',
           'Sign-in form and no administrative controls',
           'Sign-in form appeared' if not has_menu else 'Administrative controls rendered',
           'GET /api/v1/me', 'FAIL' if has_menu else 'PASS')
    read_gate(context, rows, 'admin', 'admin-center/menus', 'guest', 401)
    for path in ('admin-center/website','admin-center/business-settings','studio/items',
                 'merchandising/items?entity_type=game','admin-center/provider-operations'):
        read_gate(context, rows, 'admin', path, 'guest', 401)


def customer_cases(context, rows):
    page = open_page(context, 'admin')
    alert = page.get_by_role('alert').filter(has_text='Your account cannot perform this action.')
    alert.wait_for()
    safe = not page.locator('.business-admin').count()
    record(rows, 'admin', 'Admin Center', 'Open as a signed-in customer', 'customer', 'Permission Denied',
           'Access denied message and no administrative controls',
           'Access denied message appeared with no administrative controls' if safe else 'Administrative controls rendered',
           'GET /api/v1/admin-center/menus', 'PASS' if safe else 'FAIL')
    read_gate(context, rows, 'sessions', 'customer/sessions', 'customer', 200)
    read_gate(context, rows, 'admin?section=support', 'admin-center/lists/support', 'customer', 403)
    for path in ('admin-center/website','admin-center/business-settings','studio/items',
                 'merchandising/items?entity_type=game','admin-center/provider-operations'):
        read_gate(context, rows, 'admin', path, 'customer', 403)


def staff_cases(context, rows):
    path = 'admin?section=support'
    menus = read_gate(context, rows, path, 'admin-center/menus', 'staff', 200)
    allowed = {'dashboard', 'support', 'content', 'seo', 'notifications'}
    if menus.ok:
        data = menus.json()
        observed = {menu['id'] for menu in data['menus']}
        good = observed == allowed and data['controls'] == ['studio'] and data['review'] is True and data['approve'] is False
        record(rows, path, 'Admin Center API', 'List permitted sections and review actions', 'staff', 'Success',
               'Dashboard, Support, Content, SEO, Notifications, scoped Studio and review without approval',
               'Menu and review rights match the Support permission' if good else 'Menu or review flags differed',
               'GET /api/v1/admin-center/menus', 'PASS' if good else 'FAIL')
    page = open_page(context, path)
    page.locator('.business-admin-panel[aria-busy=false]').wait_for()
    options = page.locator('.business-admin-picker option').evaluate_all('items => items.map(i => i.value)')
    good = (set(options) == allowed | {'reviews', 'studio'}
            and page.locator('.business-admin-picker select').input_value() == 'support')
    record(rows, path, 'Admin Center', 'Open the Support section as Support Staff', 'staff', 'Success',
           'Support is selected and only assigned sections appear',
           'Support selected with scoped navigation' if good else 'Support selection or scoped navigation differed',
           'GET /api/v1/admin-center/menus and lists/support', 'PASS' if good else 'FAIL')
    page.set_viewport_size({'width': 390, 'height': 844})
    picker = page.locator('.business-admin-picker select')
    for key in ['dashboard', 'content', 'seo', 'notifications', 'reviews', 'support']:
        endpoint = 'admin-center/' + ('reviews' if key == 'reviews' else 'lists/' + key)
        with page.expect_response(lambda r, endpoint=endpoint: r.url.split('?')[0] == ORIGIN + API + endpoint) as event:
            picker.select_option(key)
        page.locator('.business-admin-panel[aria-busy=false]').wait_for()
        ok = picker.input_value() == key and event.value.ok and 'section=' + key in page.url
        record(rows, 'admin?section=' + key, 'Mobile section picker', 'Select ' + key, 'staff', 'Success',
               'Support role can load the selected view', f'HTTP {event.value.status}, selected={picker.input_value()}',
               'GET ' + API + endpoint, 'PASS' if ok else 'FAIL')
    with page.expect_response(ORIGIN + API + 'studio/items') as event:
        picker.select_option('studio')
    page.locator('.studio-form').wait_for()
    kinds = {item['kind'] for item in event.value.json()['items']}
    ok = event.value.ok and kinds <= {'help', 'faq'} and picker.input_value() == 'studio'
    record(rows, 'admin?section=studio', 'Mobile section picker', 'Open editorial studio', 'staff', 'Success',
           'Support only sees help and FAQ items', f'HTTP {event.value.status}, allowed kinds only={ok}',
           'GET ' + API + 'studio/items', 'PASS' if ok else 'FAIL')
    for section, endpoint in [('website','admin-center/website'),('business','admin-center/business-settings'),
                              ('merchandising','merchandising/items?entity_type=game'),
                              ('operations','admin-center/provider-operations')]:
        read_gate(context, rows, 'admin?section=' + section, endpoint, 'staff', 403)
    for menu, expected in (('support', 200), ('roles', 403), ('wallets', 403), ('system', 403)):
        read_gate(context, rows, 'admin?section=' + menu, 'admin-center/lists/' + menu, 'staff', expected)
    read_gate(context, rows, 'sessions', 'customer/sessions', 'staff', 403)


def session_cases(browser, context, actor, rows):
    with new_context(browser) as second:
        login(second, actor, 'customer')
        stale = open_page(second, 'sessions')
        stale.locator('.customer-account-panel').wait_for()
        primary = open_page(context, 'sessions')
        button = primary.get_by_role('button', name='Sign out all other sessions', exact=True)
        with primary.expect_response(ORIGIN + API + 'customer/sessions/revoke') as event:
            button.click()
        response = event.value
        result = request(second, 'customer/sessions')
        survivor = request(context, 'customer/sessions')
        good = response.ok and response.json().get('revoked') == 1 and result.status == 401 and survivor.status == 200
        record(rows, 'sessions', 'Customer sessions', 'Revoke other sessions from the active browser', 'customer',
               'Session Expired', 'One other session ends, and the current browser keeps access',
               f'Revoke HTTP {response.status}, revoked browser HTTP {result.status}, survivor HTTP {survivor.status}',
               'POST /api/v1/customer/sessions/revoke and GET /api/v1/customer/sessions', 'PASS' if good else 'FAIL')
        with stale.expect_response(ORIGIN + API + 'market/account/benefits') as event:
            stale.locator('.customer-menu a[href$="/membership"]').click()
        protected = event.value
        form = stale.locator('.login-panel')
        alert = stale.locator('.customer-main [role=alert]')
        form.or_(alert).first.wait_for()
        stale_signed_in = stale.locator('.header-account').count() > 0
        good = protected.status == 401 and form.is_visible() and not stale_signed_in
        record(rows, 'membership', 'Session gate', 'Use in-app navigation after another browser revokes the session',
               'customer', 'Session Expired', 'A 401 clears the signed-in shell and shows sign-in',
               f'HTTP {protected.status}, sign-in form visible={form.is_visible()}, signed-in menu={stale_signed_in}',
               'GET /api/v1/market/account/benefits', 'PASS' if good else 'FAIL')
        stale.reload(wait_until='domcontentloaded')
        stale.locator('.login-panel button[type=submit]:enabled').wait_for()
        record(rows, 'membership', 'Session gate', 'Reload a customer page from the revoked browser', 'customer',
               'Session Expired', 'The page prompts for sign-in', 'The sign-in form appeared after navigation',
               'GET /api/v1/me', 'PASS')
    primary.locator('.header-account summary').click()
    with primary.expect_response(ORIGIN + API + 'logout') as event:
        primary.locator('.header-account').get_by_role('button', name='Sign out', exact=True).click()
    response = event.value
    identity = request(context, 'me')
    ended = request(context, 'customer/sessions')
    good = response.ok and identity.ok and identity.json().get('user') is None and ended.status == 401
    record(rows, 'sessions', 'Account menu', 'Sign out', 'customer', 'Success',
           'Identity cleared and the sessions endpoint requires sign-in',
           f'Logout HTTP {response.status}, identity cleared={identity.ok and identity.json().get("user") is None}, '
           f'sessions HTTP {ended.status}', 'POST /api/v1/logout and GET /api/v1/me', 'PASS' if good else 'FAIL')


def staff_expiry(engine, context, actor, rows):
    with engine.begin() as db:
        count = db.execute(text('UPDATE sessions SET expires=0 WHERE user_id=:id'), {'id': actor[0]}).rowcount
    if count != 1:
        raise RuntimeError('qa_expected_one_synthetic_staff_session')
    result = request(context, 'admin-center/menus')
    page = open_page(context, 'admin')
    page.locator('.login-panel button[type=submit]:enabled').wait_for()
    good = result.status == 401 and not page.locator('.business-admin').count()
    record(rows, 'admin', 'Staff session gate', 'Open the Admin Center after synthetic session expiry', 'staff',
           'Session Expired', 'The expired session receives HTTP 401 and the page requires sign-in',
           f'HTTP {result.status} and sign-in form appeared', 'GET /api/v1/admin-center/menus and GET /api/v1/me',
           'PASS' if good else 'FAIL')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--run-id', required=True)
    run = parser.parse_args().run_id
    if not __debug__ or not re.fullmatch('[a-z0-9-]{2,63}', run) or ORIGIN != 'http://127.0.0.1:18015':
        raise RuntimeError('QA only')
    output = ROOT / 'reports/private' / run
    output.mkdir(exist_ok=False)
    rows = []
    engine = None
    stage = 'QA identity proof'
    try:
        proof = verify_launcher()
        engine = build_engine()
        if any(proof[key] != value for key, value in inspect_database(engine).items()):
            raise RuntimeError('qa_identity_mismatch')
        # Bind every acceptance row to the live, verified QA schema revision;
        # do not let this evidence label drift when the fixture is upgraded.
        global DB
        DB = f"QA 18015 PostgreSQL {proof['revision']}, synthetic fixtures"
        os.environ['PLAYWRIGHT_BROWSERS_PATH'] = str(ROOT / '.local-tools/parallel-playwright-browsers')
        stage = 'Start Chromium and create isolated actors'
        with sync_playwright() as playwright, identities(engine) as actors:
            browser = playwright.chromium.launch()
            stage = 'Guest gate'
            with new_context(browser) as guest:
                guest_cases(guest, rows)
            stage = 'Customer sign-in and permission gate'
            with new_context(browser) as customer:
                login(customer, actors['customer'], 'customer', rows)
                customer_cases(customer, rows)
                stage = 'Customer revoke and logout'
                session_cases(browser, customer, actors['customer'], rows)
            stage = 'Staff sign-in and permission gate'
            with new_context(browser) as staff:
                login(staff, actors['staff'], 'staff', rows)
                staff_cases(staff, rows)
                stage = 'Staff session expiry'
                staff_expiry(engine, staff, actors['staff'], rows)
            stage = 'Fixture teardown'
            browser.close()
        record(rows, 'sessions', 'QA fixture', 'Retire the test actors', 'system', 'Success',
               'Synthetic accounts suspended, sessions and role assignment removed',
               'Fixture cleanup transaction committed', 'Scoped QA database cleanup', 'PASS')
    except Exception as error:  # noqa: BLE001 - report types only, without browser or database payloads
        record(rows, 'admin', 'QA runner', stage, 'system', 'Error', 'Step completes on isolated QA',
               type(error).__name__, 'Local runner', 'FAIL')
        if isinstance(error, BrowserTimeout):
            print(f'{stage}: Chromium timed out', flush=True)
        else:
            print(f'{stage}: {type(error).__name__}', flush=True)
    finally:
        if engine is not None:
            engine.dispose()
        (output / 'roles.json').write_text(json.dumps(rows, indent=2) + '\n', encoding='utf-8')
    failures = sum(row['status'] == 'FAIL' for row in rows)
    print(f'A19 role/session QA: {len(rows)} cases, {failures} failures')
    return int(failures > 0)


if __name__ == '__main__':
    raise SystemExit(main())
