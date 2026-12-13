"""Read-only local SSR/SEO and all-locale layout evidence, without provider purchases."""
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

import httpx
from playwright.sync_api import expect, sync_playwright

URL = 'http://localhost:8000'
OUT = Path('reports/private/international-browser')
PUBLIC = ['', 'games', 'services', 'shop', 'promotions', 'news', 'skins', 'events', 'help', 'faq', 'guides']


class Html(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.tags = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def find(self, tag, **attrs):
        return [a for t, a in self.tags if t == tag and all(a.get(k) == v for k, v in attrs.items())]


def script_data(html, marker):
    return json.loads(html.split(marker, 1)[1].split('</script>', 1)[0])


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    locales = json.loads(Path('frontend/src/locales/manifest.json').read_text(encoding='utf-8'))
    http_results = []
    with httpx.Client(base_url=URL, follow_redirects=False, timeout=30) as client:
        assert client.get('/api/v1/ready').json()['fixtures'] is False
        catalog = client.get('/api/v1/market/catalog').json()
        first = catalog['games'][0]
        detail_path = 'games/' + str(first['id'])
        for locale in locales:
            titles = set()
            for path in PUBLIC + [detail_path]:
                route = f"/v4/{locale['code']}/" + path
                response = client.get(route)
                assert response.status_code == 200, (route, response.status_code)
                assert 'noindex' in response.headers['X-Robots-Tag']
                parsed = Html(response.text)
                assert parsed.find('html', lang=locale['htmlLang'], dir=locale['dir'])
                assert parsed.find('h1') and parsed.find('nav')
                assert len(parsed.find('link', rel='canonical', href=URL + route)) == 1
                meta = parsed.find('meta', name='description')
                assert len(meta) == 1 and meta[0]['content'].strip()
                title = response.text.split('<title>')[1].split('</title>')[0]
                assert title not in titles, (route, 'duplicate title')
                titles.add(title)
                alternates = parsed.find('link', rel='alternate')
                assert {x['hreflang'] for x in alternates} == {'th', 'x-default'}
                assert all('/v4/th/' in x['href'] for x in alternates)
                data = script_data(response.text, 'id="__PUBLIC_DATA__">')
                schema = script_data(response.text, 'type="application/ld+json">')
                assert schema['@context'] == 'https://schema.org'
                assert not any(x['@type'] in ('AggregateRating','Review','Offer') for x in schema['@graph'])
                assert data['fixtures'] is False and data['locale'] == locale['code']
                assert all(g['source'] == 'live' for g in data['catalog']['games'])
                if path == detail_path:
                    assert first['name'] in response.text and data['detail']['packages']
                    assert any(x['@type'] == 'VideoGame' for x in schema['@graph'])
                if path == 'games':
                    assert len(data['catalog']['games']) == 62
                    assert len(parsed.find('a')) >= 62
                if locale['code'] != 'th':
                    assert not any(x['@type'] == 'FAQPage' for x in schema['@graph'])
                http_results.append({'route': route, 'status': response.status_code, 'canonical': URL + route, 'jsonld': True})
        assert client.get('/v4/games?q=ROV').headers['location'] == '/v4/th/games?q=ROV'
        for path in ['/v4/unknown-page', '/v4/th/no-such-page', '/v4/th/games/999999999', '/v4/en/shop/not-in-catalog']:
            assert client.get(path).status_code == 404, path
        private = client.get('/v4/en/account')
        assert private.status_code == 200 and '__PUBLIC_DATA__' not in private.text and 'ld+json' not in private.text
        assert 'Disallow: /' in client.get('/robots.txt').text
        index = ElementTree.fromstring(client.get('/sitemap.xml').text)
        assert len(index) == 1
        sitemap = client.get('/sitemaps/th.xml')
        locations = [x.text for x in ElementTree.fromstring(sitemap.text).iter() if x.tag.endswith('loc')]
        assert len(locations) == len(PUBLIC) + 62
        for link in locations:
            assert urlsplit(link).netloc == 'localhost:8000' and '/v4/th/' in link
            assert client.get(link).status_code == 200, link
    (OUT / 'http.json').write_text(json.dumps(http_results, ensure_ascii=False, indent=2), encoding='utf-8')
    axe = Path('frontend/node_modules/axe-core/axe.min.js').read_text(encoding='utf-8')
    screens = []
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
        try:
            context = browser.new_context()
            page = context.new_page()
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('console', lambda message: errors.append(message.text) if 'Hydration' in message.text or 'hydration' in message.text else None)
            for locale in locales:
                for theme in ['light', 'dark']:
                    context.add_init_script(f"localStorage.setItem('socialone-theme', '{theme}')")
                    for width, height in [(1440, 1000), (768, 1024), (360, 800)]:
                        page.set_viewport_size({'width': width, 'height': height})
                        page.goto(URL + f"/v4/{locale['code']}/")
                        page.wait_for_load_state('networkidle')
                        assert page.locator('html').get_attribute('lang') == locale['htmlLang']
                        assert page.locator('html').get_attribute('dir') == locale['dir']
                        page.evaluate(axe)
                        violations = page.evaluate("async () => (await axe.run({runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']})).violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))")
                        image = f"{locale['code']}-{theme}-{width}.png"
                        page.screenshot(path=str(OUT / image), full_page=True)
                        screens.append({'locale': locale['code'], 'theme': theme, 'width': width, 'screenshot': image,
                                        'overflow': page.evaluate('document.documentElement.scrollWidth>innerWidth'), 'violations': violations})
            # Check navigation never reuses the initial page's detail snapshot.
            (OUT / 'screens.json').write_text(json.dumps({'screens': screens, 'errors': errors}, ensure_ascii=False, indent=2), encoding='utf-8')
            page.set_viewport_size({'width': 1440, 'height': 1000})
            page.goto(URL + '/v4/en/')
            page.locator('a[href="/v4/en/games"]:visible').first.click()
            expect(page.locator('h1')).to_have_text('Game top-up')
            page.locator('a[href="/v4/en/' + detail_path + '"]').first.click()
            expect(page.locator('h1')).to_have_text(first['name'])
            page.locator('.language-control>button').click()
            expect(page.locator('.language-picker input')).to_be_focused()
            page.keyboard.press('Escape')
            expect(page.locator('.language-picker')).not_to_be_visible()
            context.close()
            nojs = browser.new_context(java_script_enabled=False)
            p = nojs.new_page()
            p.goto(URL + '/v4/th/' + detail_path)
            expect(p.locator('h1')).to_have_text(first['name'])
            assert p.locator('.package-list li').count() > 0
            nojs.close()
        finally:
            browser.close()
    failures = [r for r in screens if r['overflow'] or r['violations']]
    (OUT / 'screens.json').write_text(json.dumps({'screens': screens, 'errors': errors}, ensure_ascii=False, indent=2), encoding='utf-8')
    (OUT / 'index.html').write_text('<html lang="en"><title>Local international evidence</title><h1>Local international evidence</h1>' + ''.join(f'<figure><img loading="lazy" width="360" src="{s["screenshot"]}"><figcaption>{s["locale"]} {s["theme"]} {s["width"]}</figcaption></figure>' for s in screens), encoding='utf-8')
    print(json.dumps({'http_pages': len(http_results), 'sitemap_urls_checked': len(locations), 'screens': len(screens),
                      'failed_screens': len(failures), 'browser_errors': errors, 'no_js_game_packages': True,
                      'purchases': 0, 'external_submission': 0}, ensure_ascii=False))
    assert not failures, failures
    assert not errors, errors


if __name__ == '__main__':
    main()
