"""Local QA only. Run through scripts/qa-local.ps1 -Action Responsive -RunId <fresh-slug>.

Create isolated throwaway roles like five_markets.py, exercise only read paths after sign-in,
retire both roles even on errors. No order, provider or publication operations.
"""
import argparse
import hashlib
import json
import os
import re
import secrets
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

from playwright.sync_api import sync_playwright
from sqlalchemy import text

import server
from app.database.connection import build_engine
from scripts.qa.global_responsive import ALL_WIDTHS
from scripts.qa_runtime import ORIGIN, inspect_database, verify_launcher

CUSTOMER = (
    'dashboard account profile settings security sessions change-password membership deposit cart '
    'wishlist followed-games support purchases notifications history payments refunds service-simulation '
    'orders wallet game-history'
).split()
TABS = 'providers products assets content seo support finance social-review'.split()
VIEWPORTS = [(320, 676), (390, 844), (768, 1024), (1024, 768), (1440, 960)]
SWEEP = {'dashboard', 'cart', 'deposit', 'history', 'wallet', 'support', 'admin',
         'admin?section=games', 'admin-market', 'admin/affiliate'}
MEASURE = """() => {
  const main = document.querySelector('main'), root=document.documentElement;
  const box = el=>el.getBoundingClientRect();
  const visible = el=>box(el).width>0 && box(el).height>0 && getComputedStyle(el).visibility!=='hidden';
  const key=el=>el.tagName.toLowerCase()+'.'+String(el.className).slice(0,62);
  const all=[...main.querySelectorAll('button,a,summary,input,textarea,select,[role=button]')].filter(visible);
  const controls=all.filter(e=>!e.matches('input[type=radio],input[type=checkbox]'));
  const mobile=innerWidth<=704;
  return {overflow:root.scrollWidth-innerWidth, guest:!!main.querySelector('.login-panel'),
    hasContent:main.innerText.trim().length>0, alerts:main.querySelectorAll('[role=alert]').length,
    controls:all.length, rtl:root.dir==='rtl', rows:main.querySelectorAll('tbody tr').length,
    nav:main.querySelectorAll('.business-admin-nav button').length,
    clipped:controls.filter(e=>e.clientWidth>0 && e.scrollWidth>e.clientWidth+2 && !e.matches('select,input,textarea') &&
      !['auto','scroll'].includes(getComputedStyle(e).overflowX)).map(key).slice(0,8),
    small:mobile?controls.filter(e=>e.matches('button,summary,a.primary,[role=button],input,textarea,select') &&
      (box(e).height<43.9 || box(e).width<43.9)).map(key).slice(0,8):[],
    broken:[...document.images].filter(e=>e.complete && e.currentSrc && !e.naturalWidth).length,
    tableOverflow:[...main.querySelectorAll('table')].filter(e=>box(e).width>innerWidth &&
      !e.closest('[tabindex="0"],.table-scroll,.table-wrap')).length,
    overlaps:[...document.querySelectorAll('dialog[open],[role=dialog]')].filter(visible)
      .filter(e=>box(e).right>innerWidth+1 || box(e).left< -1 || box(e).bottom>innerHeight+1).length};
}"""


@contextmanager
def identities(engine):
    os.environ['SOCIALONE_PASSWORD_SCHEME'] = 'argon2id'
    actors = {}
    with engine.begin() as conn:
        for role in ('admin', 'customer'):
            password = secrets.token_urlsafe(30)
            email = f'qa-ui-{uuid4().hex}@example.test'
            user_id = conn.scalar(text("""INSERT INTO users(email,name,password,role)
                VALUES(:email,:name,:password,:role) RETURNING id"""),
                dict(email=email, name='QA responsive ' + role, password=server.password_hash(password), role=role))
            actors[role] = (user_id, email, password)
    try:
        yield actors
    finally:
        with engine.begin() as conn:
            for uid, email, _ in actors.values():
                conn.execute(text('UPDATE users SET suspended=1 WHERE id=:id AND email=:email'),
                             dict(id=uid, email=email))
                conn.execute(text('DELETE FROM sessions WHERE user_id=:id'), dict(id=uid))


def exercise(browser, folder, role, actor, report):
    _, email, password = actor
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=False)
    result = ctx.request.post(ORIGIN + '/api/v1/login', headers={'Origin': ORIGIN},
                              data={'email': email, 'password': password}, max_redirects=0)
    assert result.ok and result.json()['user']['role'] == role, ('login', role, result.status)
    assert result.headers['x-socialone-fixtures'] == '1'
    def restrict(route):
        req = route.request
        if req.url.startswith(ORIGIN + '/') and req.method == 'GET':
            route.continue_()
        else:
            route.abort()
    ctx.route('**/*', restrict)
    page = ctx.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda _: errors.append('js'))
    page.on('response', lambda r: errors.append(r.status) if r.status>=400 else None)
    paths = list(CUSTOMER)
    if role == 'admin':
        menus = ctx.request.get(ORIGIN + '/api/v1/admin-center/menus')
        assert menus.ok
        info = menus.json()
        sections = [m['id'] for m in info['menus']]
        sections.extend(['images'] + (['reviews'] if info['review'] else []))
        report['sections'] = sections
        paths = ['admin', 'admin-market', 'admin/affiliate', 'notifications']
        paths.extend('admin?section=' + name for name in sections)
        paths.extend('admin-market?tab=' + tab for tab in TABS)
    for path in dict.fromkeys(paths):
        for lang in (['th','ar'] if path in ['dashboard','profile','admin','admin?section=games','admin-market','admin/affiliate','support','history'] else ['th']):
            errors.clear()
            url = f'{ORIGIN}/v4/{lang}/{path}'
            response = page.goto(url, wait_until='domcontentloaded', timeout=18000)
            assert response.ok and hashlib.sha256(response.body()).hexdigest() == report['index']
            page.locator('.header-account summary').wait_for()
            page.locator('main > :not(.translation-notice,.breadcrumbs,.login-panel)').first.wait_for(state='attached')
            page.evaluate('document.fonts.ready')
            page.wait_for_timeout(220)
            if path.startswith('admin?') or path=='admin':
                # The system section scopes its loading state to the monitor
                # panel; the outer business panel intentionally has no
                # aria-busy attribute there.
                ready_panel = '.admin-system-monitor[aria-busy=false]' if path == 'admin?section=system' else '.business-admin-panel[aria-busy=false]'
                page.locator(ready_panel).wait_for()
            sizes = list(VIEWPORTS)
            if path in SWEEP and lang == 'th':
                sizes.extend((w,844 if w<740 else 960) for w in ALL_WIDTHS if w not in dict(VIEWPORTS))
                sizes.extend([(640,360),(844,390)])
            for w, h in sizes:
                page.set_viewport_size({'width': w, 'height': h})
                page.wait_for_timeout(65 if (w,h) in VIEWPORTS else 32)
                if w == 320 and path in ('dashboard','history','admin'):
                    checks = {'role':role,'lang':lang,'path':path}
                    if role == 'admin':
                        checks['menuOptions'] = page.locator('.business-admin-picker select option').count()
                    elif path == 'dashboard':
                        toggle = page.locator('.customer-menu-toggle')
                        toggle.click()
                        checks['links'] = page.locator('.customer-menu a:visible').count()
                        page.keyboard.press('Escape')
                        checks['escape'] = toggle.evaluate("el=>document.activeElement===el && el.getAttribute('aria-expanded')==='false'")
                    elif page.locator('.filter-launcher:visible').count():
                        page.locator('.filter-launcher').first.click()
                        page.locator('.filter-sheet').wait_for()
                        page.wait_for_timeout(260)
                        checks['sheetOverflow'] = page.evaluate(MEASURE)['overlaps']
                        checks['anchored'] = page.locator('.filter-sheet').evaluate('el => Math.abs(el.getBoundingClientRect().bottom-innerHeight)<2')
                        page.keyboard.press('Escape')
                        page.locator('.filter-sheet').wait_for(state='hidden')
                        checks['escape'] = page.locator('.filter-launcher').first.evaluate('el=>document.activeElement===el')
                    report.setdefault('interactions',[]).append(checks)
                metrics = page.evaluate(MEASURE)
                report['cases'].append(dict(role=role, route=path, lang=lang, width=w, height=h,
                                            errors=list(errors), **metrics))
                if path in ('admin','admin?section=games','dashboard','history','cart','admin/affiliate') and w in (390,1440):
                    page.screenshot(path=folder/(role+'-'+lang+'-'+path.replace('?section=','-').replace('/','-')+f'-{w}.png'),
                                    mask=[page.locator('main input,main textarea,.business-admin-table tbody td')])
            (folder/'metrics.json').write_text(json.dumps(report,indent=1), encoding='utf8')
    ctx.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--run-id', required=True)
    run = parser.parse_args().run_id
    if not __debug__ or not re.fullmatch('[a-z0-9-]{2,63}',run) or ORIGIN!='http://127.0.0.1:18015':
        raise RuntimeError('Isolated preview required')
    proof = verify_launcher()
    engine = build_engine()
    if any(proof[k] != v for k, v in inspect_database(engine).items()):
        raise RuntimeError('QA identity mismatch')
    folder = Path('reports/private/global-responsive')/run
    folder.mkdir(parents=True,exist_ok=False)
    os.environ['PLAYWRIGHT_BROWSERS_PATH']=str(Path('.local-tools/parallel-playwright-browsers').resolve())
    report = dict(index=hashlib.sha256(Path('frontend/dist/index.html').read_bytes()).hexdigest(),cases=[])
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            with identities(engine) as actors:
                for role, actor in actors.items():
                    print('Measuring', role, flush=True)
                    exercise(browser, folder, role, actor, report)
            browser.close()
        report['completed'] = True
    finally:
        engine.dispose()
        (folder/'metrics.json').write_text(json.dumps(report,indent=1), encoding='utf8')
    print(len(report['cases']), 'cases')


if __name__=='__main__':
    main()
