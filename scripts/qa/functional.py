"""Guarded QA route, menu, link and control census. Run with qa-local.ps1 -Action Functional."""
import argparse
import hashlib
import json
import os
import re
from contextlib import contextmanager
from pathlib import Path
from secrets import token_urlsafe
from urllib.parse import urlsplit
from uuid import uuid4

from app.database.connection import build_engine
from argon2 import PasswordHasher
from playwright.sync_api import sync_playwright
from sqlalchemy import text

from scripts.qa.global_responsive import discover_samples, route_inventory
from scripts.qa_runtime import ORIGIN, inspect_database, verify_launcher
from tests.e2e.responsive_portal import CUSTOMER, TABS, identities

DOM = """() => {
 const visible = e => {
  const closedDetails = e.closest('details:not([open])')
  if (!e.getClientRects().length || e.closest('[hidden]') ||
      (closedDetails && !closedDetails.querySelector(':scope > summary')?.contains(e))) return false
  if (typeof e.checkVisibility === 'function' && !e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) return false
  return getComputedStyle(e).visibility !== 'hidden'
 }
 const nodes = [...document.querySelectorAll('a,button,input,select,textarea,form,summary,[role=button],[role=tab],[role=switch],dialog,[role=dialog]')].filter(visible)
 return {
  content: !!document.querySelector('main')?.innerText.trim(),
  login: !!document.querySelector('main .login-panel:not(.customer-recovery) form'),
  controls: nodes.map((e,i)=>{
   const referenced = (e.getAttribute('aria-labelledby')||'').split(/\\s+/).filter(Boolean)
     .map(id=>document.getElementById(id)?.innerText.trim()||'').filter(Boolean).join(' ');
   const nativeLabels = [...(e.labels||[])].map(x=>x.innerText.trim()).filter(Boolean).join(' ');
   const mediaLabels = [...e.querySelectorAll('img[alt],svg[aria-label],svg title')]
     .map(x=>x.getAttribute('alt')||x.getAttribute('aria-label')||x.textContent.trim()).filter(Boolean).join(' ');
   const textLabel = e.matches('a,button,summary,[role=button],[role=link],[role=tab],[role=switch],[role=checkbox],[role=radio],[role=combobox],[role=option]') ? e.innerText.trim() : '';
   const valueLabel = e.matches('input[type=submit],input[type=reset],input[type=button],button') ? e.getAttribute('value')||'' : '';
   const labelled = e.getAttribute('aria-label') || referenced || nativeLabels || textLabel || mediaLabels || valueLabel || e.getAttribute('alt') || e.getAttribute('title') || '';
   const nameRequired = e.matches('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=switch],[role=checkbox],[role=radio],[role=combobox],[role=option]');
   const href = e.getAttribute('href');
   let target;
   if (e.localName==='a' && href) { try { const u=new URL(href,location.href); target=u.origin===location.origin?u.pathname:u.origin; } catch {} }
   return {index:i, tag:e.localName,type:e.getAttribute('type')||e.getAttribute('role')||'',
    accessibleName:String(labelled||'').replace(/\\s+/g,' ').slice(0,120),
    nameMissing:nameRequired && !String(labelled||'').trim(),
    hrefPresent:!!href,
    linkMissingHref:e.matches('a') && !href,
    enabled:!e.matches(':disabled,[aria-disabled=true]'), area:e.closest('header,nav,footer,main,dialog')?.localName,
    target,
    brokenFragment:href?.startsWith('#') && !document.getElementById(e.hash.slice(1)) || undefined
   };
  }),
  alerts:document.querySelectorAll('main [role=alert]').length
 }
}"""


def cleanup_stale_staff_fixtures(engine):
    """Recover only this harness's named synthetic support fixtures after interruption."""
    with engine.begin() as db:
        role_ids = db.execute(text(
            "SELECT id FROM staff_roles WHERE name LIKE 'QA functional support %'"
        )).scalars().all()
        for role_id in role_ids:
            user_ids = db.execute(text("""SELECT u.id FROM users u
                JOIN role_assignments a ON a.user_id=u.id
                WHERE a.role_id=:role AND u.email LIKE 'qa-functional-staff-%@example.test'"""),
                                  {'role': role_id}).scalars().all()
            for user_id in user_ids:
                db.execute(text('UPDATE users SET suspended=1 WHERE id=:id'), {'id': user_id})
                db.execute(text('DELETE FROM sessions WHERE user_id=:id'), {'id': user_id})
                db.execute(text('DELETE FROM role_assignments WHERE user_id=:id AND role_id=:role'),
                           {'id': user_id, 'role': role_id})
            db.execute(text('DELETE FROM role_permissions WHERE role_id=:role'), {'role': role_id})
            db.execute(text('DELETE FROM staff_roles WHERE id=:role'), {'role': role_id})


@contextmanager
def staff_identity(engine):
    """Create and remove one disposable support-only identity in QA PostgreSQL."""
    cleanup_stale_staff_fixtures(engine)
    marker = uuid4().hex
    password = token_urlsafe(30)
    email = f'qa-functional-staff-{marker}@example.test'
    with engine.begin() as db:
        role_id = db.scalar(text('INSERT INTO staff_roles(name) VALUES(:name) RETURNING id'),
                            {'name': f'QA functional support {marker}'})
        db.execute(text("INSERT INTO role_permissions(role_id,permission) VALUES(:role,'support')"),
                   {'role': role_id})
        user_id = db.scalar(text("""INSERT INTO users(email,name,password,role)
            VALUES(:email,'QA functional support',:password,'customer') RETURNING id"""),
                            {'email': email, 'password': PasswordHasher().hash(password)})
        db.execute(text('INSERT INTO role_assignments(user_id,role_id) VALUES(:user,:role)'),
                   {'user': user_id, 'role': role_id})
    try:
        yield (user_id, email, password)
    finally:
        with engine.begin() as db:
            db.execute(text('UPDATE users SET suspended=1 WHERE id=:id AND email=:email'),
                       {'id': user_id, 'email': email})
            db.execute(text('DELETE FROM sessions WHERE user_id=:id'), {'id': user_id})
            db.execute(text('DELETE FROM role_assignments WHERE user_id=:id AND role_id=:role'),
                       {'id': user_id, 'role': role_id})
            db.execute(text('DELETE FROM staff_roles WHERE id=:role'), {'role': role_id})


def visit(context, role, evidence, out):
    page = context.new_page()
    page.set_default_timeout(6000)
    page.set_viewport_size({'width': 1440, 'height': 960})
    calls, errors = [], []
    page.on('pageerror', lambda e: errors.append(e.name))

    def observe(response):
        path = urlsplit(response.url).path
        if path.startswith('/api/'):
            calls.append([path, response.status])
        expected_guest = response.status == 401 and role == 'Guest' and path in (
            '/api/v1/me', '/api/v1/market/notifications/unread')
        if response.status >= 400 and response.request.resource_type != 'document' and not expected_guest:
            errors.append([path, response.status])

    page.on('response', observe)
    routes = route_inventory()
    if role == 'Guest':
        samples = discover_samples(page, 'th', routes, {}, 6000)
        for key, config in routes.items():
            if key.startswith('history/:'):
                samples[key] = 'history/social/1'
            if config['sample'] is None:
                config['sample'] = samples.get(key)
    elif role == 'Customer':
        routes = {k: routes[k] for k in CUSTOMER}
    elif role == 'Staff':
        menus = context.request.get(ORIGIN + '/api/v1/admin-center/menus', max_redirects=0)
        assert menus.ok and menus.headers['x-socialone-fixtures'] == '1'
        data = menus.json()
        assert {menu['id'] for menu in data['menus']} == {
            'dashboard', 'support', 'content', 'seo', 'notifications'}
        assert data['controls'] == ['studio'] and data['review'] is True and data['approve'] is False
        paths = ['admin']
        paths += ['admin?section=' + menu['id'] for menu in data['menus']]
        paths += ['admin?section=reviews', 'admin?section=studio']
        routes = {key: {'sample': key, 'status': 200} for key in paths}
    else:
        menus = context.request.get(ORIGIN + '/api/v1/admin-center/menus', max_redirects=0)
        assert menus.ok and menus.headers['x-socialone-fixtures'] == '1'
        data = menus.json()
        sections = [m['id'] for m in data['menus']] + data['controls'] + ['images'] + (['reviews'] if data['review'] else [])
        paths = ['admin', 'admin-market', 'admin/affiliate', 'notifications']
        paths += ['admin?section=' + key for key in sections] + ['admin-market?tab=' + tab for tab in TABS]
        routes = {key: {'sample': key, 'status': 200} for key in paths}
    for key, config in routes.items():
        calls.clear()
        errors.clear()
        path = config['sample']
        gate = role == 'Guest' and (config.get('access') != 'public' or key in ('login', 'register'))
        row = {'role': role, 'route': '/v4/th/' + (path if path is not None else key), 'pattern': key,
                   'component': 'RouterView', 'action': 'Visit directly', 'expected': f"HTTP {config['status']}, main content, login={gate}",
                   'db': 'Navigation only. No business mutation requested', 'status': 'NOT_VERIFIED', 'api': '',
                   'state': 'Permission Denied' if gate and key not in ('login', 'register') else 'Success',
                   'evidence': (out / 'pages.json').as_posix() + '#' + role + ':' + key, 'actual': 'No published sample'}
        evidence.append(row)
        if path is None:
            continue
        try:
            response = page.goto(ORIGIN + row['route'], wait_until='domcontentloaded')
            assert hashlib.sha256(response.body()).digest() == hashlib.sha256(Path('frontend/dist/index.html').read_bytes()).digest()
            page.locator('main').wait_for()
            if gate:
                page.locator('.login-panel form').wait_for()
            elif role != 'Guest':
                page.locator('.header-account summary').wait_for()
            page.wait_for_timeout(380)
            if role == 'Admin' and path.startswith(('admin?', 'admin-market?')):
                if 'section=' in path:
                    key_id = path.split('=')[1]
                    panels = {'website': '.website-form', 'studio': '.studio-form', 'business': '.business-settings',
                              'merchandising':'#market-manager-title', 'operations':'#provider-operations-title', 'sources':'.source-summary'}
                    page.locator(panels.get(key_id, '.business-admin-panel[aria-busy=false]')).wait_for()
                    assert page.locator('.business-admin-picker select').input_value() == key_id
                else:
                    assert page.locator('.admin-tabs [aria-pressed=true]').count() == 1
            if role == 'Staff' and path.startswith('admin?section='):
                if path.endswith('=studio'):
                    page.locator('.studio-form').wait_for()
                else:
                    page.locator('.business-admin-panel[aria-busy=false]').wait_for()
                assert page.locator('.business-admin-picker select').input_value() == path.split('=', 1)[1]
            dom = page.evaluate(DOM)
            row['controls'] = dom.pop('controls')
            row['actual'] = f"HTTP {response.status}, {dom}, controls={len(row['controls'])}, errors={errors}"
            ok = response.status == config['status'] and dom['content'] and dom['login'] == gate and not errors
            row['status'] = 'PASS' if ok else 'FAIL'
        except Exception as exc:  # noqa: BLE001 - sanitize browser exceptions and record per-case failure
            row.update(status='FAIL', actual=type(exc).__name__ + ' ' + str(errors))
        row['api'] = ', '.join(f'GET {k} {v}' for k, v in calls) or 'Document only'
        (out / 'pages.json').write_text(json.dumps(evidence), encoding='utf8')
    page.close()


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
    evidence = []
    with sync_playwright() as p, identities(engine) as actors, staff_identity(engine) as staff_actor:
        browser = p.chromium.launch()
        for role in ('Guest', 'Customer', 'Staff', 'Admin'):
            context = browser.new_context(service_workers='block', accept_downloads=False)
            if role != 'Guest':
                if role == 'Staff':
                    _, email, password = staff_actor
                else:
                    _, email, password = actors[role.lower()]
                reply = context.request.post(ORIGIN + '/api/v1/login', headers={'Origin': ORIGIN},
                                             data={'email': email, 'password': password}, max_redirects=0)
                expected_role = 'admin' if role == 'Staff' else role.lower()
                assert reply.ok and reply.json()['user']['role'] == expected_role and reply.headers['x-socialone-fixtures'] == '1'
            context.route('**/*', lambda r: r.continue_() if r.request.method == 'GET'
                          and r.request.url.startswith((ORIGIN + '/', 'http://localhost:18015/')) else r.abort())
            visit(context, role, evidence, out)
            context.close()
            print(role, len(evidence), flush=True)
        browser.close()
    assert verify_launcher() == proof
    (out / 'verified.json').write_text(json.dumps({'instance': proof['instance'], 'revision': proof['revision'],
        'index': hashlib.sha256(Path('frontend/dist/index.html').read_bytes()).hexdigest()}), encoding='utf8')
    engine.dispose()
    bad = [(r['role'], r['pattern'], r['status']) for r in evidence if r['status'] != 'PASS']
    print('exceptions', bad)
    return int(any(r['status'] == 'FAIL' for r in evidence))


if __name__ == '__main__':
    raise SystemExit(main())
