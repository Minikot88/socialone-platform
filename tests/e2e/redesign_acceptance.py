"""Read-only development storefront acceptance: no fixture creation or purchases."""
import json
import re
from pathlib import Path

import httpx
from playwright.sync_api import expect, sync_playwright

URL = 'http://127.0.0.1:18015'
OUT = Path('reports/private/redesign-browser')


def main():
    from httpx import get
    if URL != 'http://127.0.0.1:18015' or get(URL + '/api/v1/ready', trust_env=False).json().get('fixtures') is not True:
        raise SystemExit('Session and write tests require the isolated QA fixture runtime.')
    OUT.mkdir(parents=True, exist_ok=True)
    with httpx.Client(base_url=URL) as client:
        assert client.get('/api/v1/ready').json()['fixtures'] is False
        catalog = client.get('/api/v1/market/catalog').json()
        assert len(catalog['games']) == 62 and all(g['source'] == 'live' for g in catalog['games'])
        assert all(s['source'] == '24social' for s in catalog['services'])
        assert client.get('/api/v1/shop/products').json()['products'] == []
        assert client.get('/api/v1/market/articles').json()['articles'] == []
        detail = client.get('/api/v1/market/games/' + str(catalog['games'][0]['id'])).json()
        assert not any('cost' in p for p in detail['packages'])
    axe = Path('frontend/node_modules/axe-core/axe.min.js').read_text(encoding='utf-8')
    results = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        try:
            for role, credentials, routes in [
                ('guest', None, ['', 'games', 'services', 'shop', 'news', 'skins', 'events', 'promotions', 'help', 'login']),
                ('customer', ('demo@local.test', 'LocalDemo123!'), ['account', 'wallet', 'history', 'game-history', 'purchases', 'orders', 'notifications', 'games', 'services', 'help']),
                ('admin', ('admin@local.test', 'LocalAdmin123!'), ['admin', 'admin-market']),
            ]:
                context = browser.new_context()
                if credentials:
                    assert context.request.post(URL + '/api/v1/login', data={'email': credentials[0], 'password': credentials[1]}, headers={'Origin': URL}).ok
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                for theme in ['light', 'dark']:
                    context.add_init_script(f"localStorage.setItem('socialone-theme', '{theme}')")
                    for width, height in [(1440, 1000), (768, 1024), (360, 800)]:
                        page.set_viewport_size({'width': width, 'height': height})
                        for route in routes:
                            page.goto(URL + '/v4/' + route)
                            page.wait_for_load_state('networkidle')
                            page.evaluate('document.fonts.ready')
                            assert not page.locator('[role="alert"]:visible').count(), (role, route, 'unexpected page error')
                            if role == 'guest':
                                assert not re.search(r'synthetic|fixture|mock catalog', page.locator('body').inner_text(), re.I)
                            page.evaluate(axe)
                            violations = page.evaluate("async () => (await axe.run({runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']})).violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))")
                            path = f'{role}-{route or "home"}-{theme}-{width}.png'
                            page.screenshot(path=str(OUT / path), full_page=True)
                            results.append({'role': role, 'route': route, 'theme': theme, 'width': width,
                                            'overflow': page.evaluate('document.documentElement.scrollWidth>innerWidth'),
                                            'violations': violations, 'screenshot': path})
                assert not errors, errors
                if role == 'guest':
                    page.goto(URL + '/v4/games')
                    page.get_by_role('button', name='ดูแพ็กเกจ').first.click()
                    expect(page.get_by_role('dialog')).to_be_visible()
                    page.keyboard.press('Escape')
                    expect(page.get_by_role('dialog')).not_to_be_visible()
                context.close()
        finally:
            browser.close()
    (OUT / 'results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    failed = [r for r in results if r['overflow'] or r['violations']]
    print(json.dumps({'screens': len(results), 'failed_screens': len(failed), 'rules': sorted({v['id'] for r in failed for v in r['violations']}),
                      'fixtures_created': 0, 'purchases_submitted': 0}))
    raise SystemExit(bool(failed))


if __name__ == '__main__':
    main()
