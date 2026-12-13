"""Read-only smoke checks for the main loopback storefront. Never submit a form."""
import hashlib
import json
import sys
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / '.local-tools'))

ORIGIN = 'http://localhost:8000'
MARKETS = ['games', 'services', 'game-accounts', 'offers/gear', 'offers/membership']
AUTH = ['login', 'register', 'dashboard', 'admin', 'wallet', 'notifications']
PUBLIC_ART = {'24term.in.th', 'cdn.24term.in.th', 'cmsassets.rgpub.io', 'images.blz-contentstack.com', 'bnetcmsus-a.akamaihd.net'}


def run(folder, report):
    from playwright.sync_api import sync_playwright

    build = json.loads((folder.parent / 'web-image.json').read_text())['nginx']['payload']
    with sync_playwright() as driver:
        browser = driver.chromium.launch(channel='chrome', headless=True)
        report['chrome'] = browser.version
        ctx = browser.new_context(viewport={'width': 1440, 'height': 980}, service_workers='block')
        page = ctx.new_page()
        page.set_default_timeout(12000)

        def handle(route):
            req = route.request
            u = urlsplit(req.url)
            image = req.resource_type == 'image' and u.scheme == 'https' and u.hostname in PUBLIC_ART
            if req.method in ('GET', 'HEAD') and (req.url.startswith(ORIGIN+'/') or image):
                route.continue_()
            else:
                report['blocked'].append([req.method, u.netloc, u.path])
                route.abort()

        def observe(res):
            path = urlsplit(res.url).path
            if res.status >= 400:
                report['http_errors'].append([res.status, path])
            if path.startswith('/v4/assets/') and res.status == 200:
                report['assets'][path] = res.status

        ctx.route('**/*', handle)
        page.on('response', observe)
        page.on('pageerror', lambda e: report['exceptions'].append(e.name))
        page.on('console', lambda m: report['console'].append(m.text[:120]) if m.type == 'error' else None)
        for width in (1440, 390, 320):
            page.set_viewport_size({'width': width, 'height': 980 if width == 1440 else 844})
            for name in [''] + MARKETS + (AUTH + ['news'] if width == 1440 else []):
                key = f"{width}-{name.replace('/', '-') or 'home'}"
                report['stage'] = key
                path = '/v4/th/' + name if name else '/'
                url = ORIGIN + path
                direct = page.goto(url, wait_until='domcontentloaded')
                page.locator('main').wait_for()
                reload = page.reload(wait_until='networkidle')
                row = report['pages'][key] = dict(direct=direct.status, reload=reload.status, path=urlsplit(page.url).path,
                    noindex='noindex' in reload.headers.get('x-robots-tag', ''), login=page.locator('.login-panel form').is_visible(),
                    overflow=page.evaluate('document.documentElement.scrollWidth - innerWidth'),
                    heading=page.locator('main h1').all_inner_texts()[:1],
                    broken=page.locator('img').evaluate_all("imgs => imgs.filter(i=>i.complete && !i.naturalWidth).length"),
                    old_port=':18014' in page.content())
                page.screenshot(path=folder / (key + '.png'))
                assert direct.status == reload.status == 200 and row['noindex'] and url == page.url
                assert row['login'] == (name in AUTH) and not row['old_port']
                if name:
                    continue
                cards = page.locator('.homepage-market-navigation > .market-nav-card')
                cards.first.wait_for()
                sizes = cards.evaluate_all("""items=>items.map(c=>[c.getAttribute('href'),c.offsetTop,c.offsetWidth,c.offsetHeight])""")
                report['cards'][width] = sizes
                assert [c[0] for c in sizes] == ['/v4/th/' + m for m in MARKETS]
                assert len({c[1] for c in sizes}) == (1 if width > 1000 else 2)
                assert sum(c[1] == sizes[0][1] for c in sizes) == (5 if width > 1000 else 3)
                assert all(max(c[i] for c in sizes)-min(c[i] for c in sizes) <= 1 for i in (2, 3))
                if width == 1440:
                    for i, m in enumerate(MARKETS):
                        cards.nth(i).click()
                        page.wait_for_url(ORIGIN+'/v4/th/'+m)
                        page.wait_for_load_state('networkidle')
                        report['clicks'].append(urlsplit(page.url).path)
                        page.go_back(wait_until='domcontentloaded')
                        cards.first.wait_for()
                        assert page.url == ORIGIN+'/'
                else:
                    menu = page.locator('.mobile-menu-toggle')
                    menu.focus()
                    page.keyboard.press('Enter')
                    assert menu.get_attribute('aria-expanded') == 'true'
                    page.keyboard.press('Escape')
                    page.wait_for_function("document.activeElement === document.querySelector('.mobile-menu-toggle')")
                    assert menu.get_attribute('aria-expanded') == 'false'
                    report['menu_escape'].append(width)
        report['stage'] = 'language'
        page.set_viewport_size({'width': 1440, 'height': 960})
        page.goto(ORIGIN+'/', wait_until='networkidle')
        page.locator('.language-control > button:visible').first.click()
        report['languages'] = page.locator('.language-list bdi').evaluate_all('items=>items.map(e=>e.lang)')
        page.locator('.language-list bdi[lang^="en"]').first.click()
        page.wait_for_url('**/v4/en/**')
        page.reload(wait_until='networkidle')
        report['english'] = [page.url, page.locator('html').get_attribute('lang')]
        page.screenshot(path=folder / 'en.png')
        assert len(report['languages']) == 14 and report['english'][1].startswith('en')
        report['stage'] = 'assets'
        for path in list(report['assets']):
            response = ctx.request.get(ORIGIN+path, max_redirects=0)
            digest = hashlib.sha256(response.body()).hexdigest()
            assert response.status == 200 and build['dist/' + path[4:]] == digest
            report['assets'][path] = digest
        assert all(any(p.endswith(ext) and '/index-' in p for p in report['assets']) for ext in ('.js', '.css'))
        assert not any((report['exceptions'], report['http_errors'], report['blocked'], report['console']))
        assert all(r['overflow'] <= 1 and not r['broken'] for r in report['pages'].values())
        report['stage'] = 'complete'
        browser.close()


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Assertions required')
    target = ROOT / 'reports/private/local8000-1212' / Path(sys.argv[1]).name
    target.mkdir(exist_ok=False)
    result = dict(pages={}, cards={}, menu_escape=[], clicks=[], blocked=[], assets={}, http_errors=[], exceptions=[], console=[])
    try:
        run(target, result)
    finally:
        (target/'result.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf8')
        print(result.get('stage'), len(result['pages']), len(result['assets']), 'asset requests')
