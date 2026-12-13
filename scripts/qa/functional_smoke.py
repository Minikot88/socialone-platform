"""A read-only, anonymous main storefront smoke. No credentials, redirects off-origin or mutations."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

HOST = 'http://localhost:8000'
PATHS = ['', 'games', 'services', 'game-accounts', 'offers/gear', 'offers/membership',
         'news', 'login', 'register', 'dashboard', 'admin', 'wallet', 'notifications']
OUT = Path('reports/private/functional-1212/main.json')


def main():
    os.environ['PLAYWRIGHT_BROWSERS_PATH'] = str(Path('.local-tools/parallel-playwright-browsers').resolve())
    rows = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(service_workers='block', accept_downloads=False)
        context.route('**/*', lambda r: r.continue_() if r.request.method == 'GET'
                      and r.request.url.startswith(HOST + '/') else r.abort())
        page = context.new_page()
        page.set_default_timeout(7000)
        errors, methods = [], set()
        page.on('pageerror', lambda e: errors.append(e.name))
        page.on('response', lambda r: methods.add(r.request.method))
        page.on('response', lambda r: errors.append([r.status, urlsplit(r.url).path])
                if r.status >= 400 and not (r.status == 401 and '/api/v1/me' in r.url) else None)
        for path in PATHS:
            errors.clear()
            url = HOST + ('/v4/th/' + path if path else '/')
            try:
                res = page.goto(url, wait_until='domcontentloaded')
                page.locator('main').wait_for()
                page.wait_for_timeout(550)
                gate = page.locator('.login-panel form').is_visible()
                ok = (res.status == 200 and page.url == url and gate == (path in PATHS[7:])
                      and not errors and methods == {'GET'} and bool(page.locator('main').inner_text().strip()))
                actual = f'HTTP {res.status}, login={gate}, errors={errors}, methods={sorted(methods)}'
            except Exception as exc:  # noqa: BLE001 - sanitize browser exceptions and record per-case failure
                ok, actual = False, type(exc).__name__
            rows.append({'role': 'Guest', 'route': url, 'component': 'Main smoke', 'action': 'Open anonymously',
                             'expected': 'HTTP 200 with content, login for auth/private routes and no unexpected errors',
                             'actual': actual, 'api': 'GET ' + urlsplit(url).path, 'db': 'No write test. Anonymous GET only',
                             'status': 'PASS' if ok else 'FAIL', 'state': 'Success', 'evidence': str(OUT)})
        browser.close()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(rows, indent=2), encoding='utf8')
    print('Main GET only', len(rows), 'failures', [r['route'] for r in rows if r['status'] == 'FAIL'])
    return int(any(r['status'] == 'FAIL' for r in rows))


if __name__ == '__main__':
    raise SystemExit(main())
