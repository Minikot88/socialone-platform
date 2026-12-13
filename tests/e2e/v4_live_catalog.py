"""Local acceptance of imported data; never places provider orders."""
import argparse
import json
from pathlib import Path

import httpx
from playwright.sync_api import expect, sync_playwright

URL = 'http://127.0.0.1:18015'


def main():
    from httpx import get
    if URL != 'http://127.0.0.1:18015' or get(URL + '/api/v1/ready', trust_env=False).json().get('fixtures') is not True:
        raise SystemExit('Session and write tests require the isolated QA fixture runtime.')
    parser = argparse.ArgumentParser()
    parser.add_argument('--publish', action='store_true', help='Publish imported packages with explicit markup')
    parser.add_argument('--markup-bps', type=int, help='Explicit markup in basis points; required with --publish')
    args = parser.parse_args()
    if args.publish and (args.markup_bps is None or not 0 <= args.markup_bps <= 100000):
        parser.error('--publish requires an explicit --markup-bps between 0 and 100000')
    with httpx.Client(base_url=URL, headers={'Origin': URL}, timeout=30) as client:
        response = client.post('/api/v1/login', json={
            'email': 'admin@local.test', 'password': 'LocalAdmin123!',
        })
        response.raise_for_status()
        client.headers['X-CSRF-Token'] = response.json()['user']['csrf']
        response = client.get('/api/v1/admin/game-catalog')
        response.raise_for_status()
        packages = [p for p in response.json()['packages'] if p['source'] == 'live' and p['available']]
        assert packages, 'No live packages imported'
        if args.publish:
            for package in packages:
                for action, body in [
                    ('game-price', {'id': package['id'], 'mode': 'percentage', 'amount': args.markup_bps, 'confirmed': True}),
                    ('game-publish', {'id': package['id'], 'publish': 1,
                                      'note': 'Owner-authorized live catalog, Test Wallet only, explicit local pricing'}),
                ]:
                    result = client.post('/api/v1/admin/' + action, json=body)
                    assert result.status_code == 200, (action, package['id'], result.status_code)
        catalog = client.get('/api/v1/market/catalog')
        catalog.raise_for_status()
        games = [g for g in catalog.json()['games'] if g['source'] == 'live']
        assert games
    screenshots = Path('reports/private/v4-browser')
    screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        try:
            page = browser.new_page()
            for width, height in [(1440, 900), (768, 1024), (360, 800)]:
                page.set_viewport_size({'width': width, 'height': height})
                page.goto(URL + '/v4/games')
                expect(page.get_by_role('heading', name=games[0]['name'], exact=True)).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.screenshot(path=str(screenshots / f'live-games-{width}.png'), full_page=True)
            login = page.request.post(URL + '/api/v1/login', data={
                'email': 'admin@local.test', 'password': 'LocalAdmin123!',
            }, headers={'Origin': URL})
            assert login.ok
            page.set_viewport_size({'width': 1440, 'height': 900})
            page.goto(URL + '/v4/admin-market')
            expect(page.get_by_role('heading', name='24term · Live Read-Only')).to_be_visible()
            expect(page.get_by_text('live: 62 เกม / 665 แพ็กเกจ', exact=True)).to_be_visible()
            page.get_by_role('button', name='Sync แค็ตตาล็อก', exact=True).click()
            expect(page.get_by_text('ส่งงาน Sync แล้ว กดรีเฟรชเพื่อตรวจผล', exact=True)).to_be_visible()
            page.screenshot(path=str(screenshots / 'live-provider-admin.png'), full_page=True)
        finally:
            browser.close()
    print(json.dumps({'live_games_visible': len(games), 'imported_packages': len(packages),
                      'viewports': 3, 'admin_manual_sync_queued': True, 'provider_orders_sent': 0}))


if __name__ == '__main__':
    main()
