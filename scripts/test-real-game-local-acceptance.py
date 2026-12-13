"""Read-only Chrome acceptance on the normal 18014 storefront. Never buy or publish."""
import json
from pathlib import Path

import httpx
from playwright.sync_api import expect, sync_playwright

BASE = 'http://127.0.0.1:18014'
OUT = Path('reports/private/real-game-local-browser')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    axe = Path('frontend/node_modules/axe-core/axe.min.js').read_text(encoding='utf-8')
    with httpx.Client(base_url=BASE, timeout=20) as client:
        ready = client.get('/api/v1/ready').json()
        assert ready['fixtures'] is False and ready['database'] == 'postgresql'
        catalog = client.get('/api/v1/market/catalog').json()
        assert len(catalog['games']) == 62
        assert all(game['source'] == 'live' for game in catalog['games'])
        articles = client.get('/api/v1/market/articles').json()['articles']
        assert all(article['source_url'].startswith('https://') for article in articles)
        assert not any('synthetic' in article['title'].lower() for article in articles)
        for path in ('/v4/th/', '/v4/th/games', '/v4/th/news', '/v4/th/events', '/v4/th/account'):
            response = client.get(path)
            assert response.status_code == 200 and 'noindex' in response.headers.get('x-robots-tag', '')
            if path.endswith('/account'):
                assert 'no-store' in response.headers.get('cache-control', '')
    screens, errors = [], []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        for role, credentials, paths in [
            ('guest', None, ['', 'games', 'games/' + str(catalog['games'][0]['id']), 'shop', 'news', 'skins', 'events', 'promotions', 'help']),
            ('customer', ('demo@local.test', 'LocalDemo123!'), ['dashboard', 'account', 'notifications']),
            ('admin', ('admin@local.test', 'LocalAdmin123!'), ['admin-market', 'admin']),
        ]:
            context = browser.new_context()
            if credentials:
                login = context.request.post(BASE + '/api/v1/login', data={'email': credentials[0], 'password': credentials[1]}, headers={'Origin': BASE})
                assert login.ok
            page = context.new_page()
            page.on('pageerror', lambda error: errors.append(str(error)))
            for width in (1440, 390):
                page.set_viewport_size({'width': width, 'height': 900})
                for theme in ('light', 'dark'):
                    for path in paths:
                        page.goto(BASE + '/v4/th/' + path)
                        expect(page.locator('main h1')).to_be_visible()
                        expect(page.locator('html')).to_have_attribute('data-fixtures', 'false')
                        expect(page.locator('.fixture-banner')).to_be_hidden()
                        if page.locator('html').get_attribute('data-theme') != theme:
                            page.get_by_role('button', name='โหมดมืด' if theme == 'dark' else 'โหมดสว่าง', exact=True).click()
                        expect(page.locator('html')).to_have_attribute('data-theme', theme)
                        page.wait_for_timeout(150)
                        page.evaluate(axe)
                        violations = page.evaluate("""async () => (await axe.run({runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']})).violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))""")
                        result = {'role': role, 'path': path, 'width': width, 'theme': theme,
                                  'overflow': page.evaluate('document.documentElement.scrollWidth>innerWidth'),
                                  'broken_images': page.locator('img').evaluate_all('(images)=>images.filter(i=>i.complete&&i.naturalWidth===0).length'),
                                  'violations': violations}
                        screens.append(result)
                        if theme == 'light' and path in ('', 'games', 'skins', 'events'):
                            page.screenshot(path=str(OUT / f'{role}-{path or "home"}-{width}.png'), full_page=True)
            if role == 'admin':
                page.set_viewport_size({'width': 1440, 'height': 1000})
                page.goto(BASE + '/v4/th/admin-market')
                page.get_by_role('button', name='ข่าวและเนื้อหา', exact=True).click()
                expect(page.locator('section[aria-labelledby="game-sources-title"] .section-heading span')).to_have_text('62')
                for panel in ('providers', 'finance', 'seo'):
                    expect(page.locator(f'[data-admin-panel="{panel}"]')).to_be_hidden()
                page.screenshot(path=str(OUT / 'admin-real-sources.png'))
                page.get_by_role('button', name='Asset Library', exact=True).click()
                expect(page.locator('section[aria-labelledby="assets-title"]')).to_be_visible()
                page.screenshot(path=str(OUT / 'admin-real-assets.png'))
            context.close()
        browser.close()
    failures = [s for s in screens if s['overflow'] or s['broken_images'] or s['violations']]
    result = {'base_url': BASE, 'fixtures': False, 'live_games': len(catalog['games']),
              'published_articles': len(articles), 'screens': screens, 'failed_screens': len(failures),
              'page_errors': errors, 'provider_purchases': 0, 'content_publications': 0,
              'manual_wcag_conformance': 'NOT VERIFIED'}
    (OUT / 'result.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'screens': len(screens), 'failed_screens': len(failures), 'page_errors': errors,
                      'rule_ids': sorted({v['id'] for s in failures for v in s['violations']})}))
    assert not failures and not errors


if __name__ == '__main__':
    main()
