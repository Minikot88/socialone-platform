"""All 14 language selections preserve the checkout and authenticated account."""
import json
from pathlib import Path
from urllib.parse import quote, urlencode, urlsplit
from uuid import uuid4

import httpx
from playwright.sync_api import Page, expect, sync_playwright
from sqlalchemy import text
from v4_marketplace import URL, get, post, register

from app.main import app


def check_shop_recommendations(page: Page, sku: str, alias: str, german_title: str, suffix: str):
    page.goto(URL + '/v4/th/shop')
    recommended = page.get_by_role('region', name='สินค้าแนะนำ')
    item = recommended.locator(f'a[href="/v4/th/shop/{sku}?source_ref=1"]')
    expect(item).to_have_accessible_name('Synthetic language checkout')
    screenshots = Path('reports/private/v4-browser') / ('shop-recommendations-' + suffix)
    screenshots.mkdir(parents=True, exist_ok=True)
    for width, height in ((390, 900), (1440, 900)):
        page.set_viewport_size({'width': width, 'height': height})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
        recommended.screenshot(path=str(screenshots / f'shop-recommendations-{width}.png'))
    print('Shop recommendation captures: ' + screenshots.as_posix(), flush=True)
    page.set_viewport_size({'width': 390, 'height': 900})
    item.click()
    expect(page.get_by_role('heading', level=1)).to_have_text('Synthetic language checkout')
    with page.expect_response(lambda response: f'shop_sku={sku}' in response.url and response.ok) as request:
        page.locator(f'a[href="/v4/th/shop?q={sku}&exact_sku=1"]').click()
    focused = request.value.json()['shop']
    assert [product['sku'] for product in focused['products']] == [sku] and not focused['recommended']
    expect(page).to_have_url(URL + '/v4/th/shop?q=' + sku + '&exact_sku=1')
    expect(page.get_by_role('heading', name='Synthetic language checkout')).to_be_visible()
    expect(page.get_by_role('region', name='สินค้าแนะนำ')).to_have_count(0)
    page.goto(URL + '/v4/de/shop')
    recommended = page.get_by_role('region', name='Empfohlene Produkte')
    item = recommended.locator(f'a[href="/v4/de/shop/{alias}"]')
    expect(item).to_have_accessible_name(german_title)
    item.click()
    expect(page.get_by_role('heading', level=1)).to_have_text(german_title)
    page.goto(URL + '/v4/th/shop?q=' + sku)
    expect(page.get_by_role('heading', level=1)).to_be_visible()
    expect(page.get_by_role('region', name='สินค้าแนะนำ')).to_have_count(0)


def check_editorial_routes(page: Page, owner: httpx.Client, csrf: str, suffix: str):
    slug = 'news-' + suffix
    article = {
        'slug': slug,
        'title': 'Synthetic QA news ' + suffix,
        'summary': 'Isolated editorial fixture',
        'body': 'Official source links are reviewed before real editorial publication.',
        'category': 'news',
        'verified': True,
        'source_url': 'https://example.test/editorial-fixture',
        'state': 'published',
    }
    post(owner, 'market/staff/articles', article, csrf)
    try:
        public_search = get(owner, 'market/search?locale=th&q=' + slug)
        assert public_search['total'] == 1
        assert public_search['items'][0]['kind'] == 'news'
        assert public_search['items'][0]['route']['path'] == '/news/' + slug
        assert public_search['items'][0]['route']['query'] == {'source_ref': '1'}
        detail = URL + '/v4/th/news/' + slug
        page.goto(detail)
        expect(page.get_by_role('heading', level=1)).to_have_text(article['title'])
        expect(page.get_by_text(article['body'], exact=True)).to_be_visible()
        expect(page.get_by_role('link', name=article['source_url'])).to_have_attribute('href', article['source_url'])

        menu = page.get_by_role('button', name='เมนู', exact=True)
        expect(menu).to_have_attribute('aria-expanded', 'false')
        menu.click()
        expect(menu).to_have_attribute('aria-expanded', 'true')
        search = page.get_by_role('search')
        search.get_by_role('searchbox').fill(slug)
        search.get_by_role('button', name='ค้นหา', exact=True).click()
        page.locator('.search-results').get_by_role('link', name=article['title']).click()
        expect(page).to_have_url(detail + '?source_ref=1')
        expect(page.get_by_role('heading', level=1)).to_have_text(article['title'])

        page.goto(URL + '/v4/th/guides/game-topup')
        expect(page.get_by_role('heading', level=1)).to_have_text('เติมเกมและตรวจ UID อย่างไร')
        expect(page.locator('main ol li')).to_have_count(3)
        for path in ('news/missing-' + suffix, 'guides/missing-' + suffix):
            get(owner, 'market/render-snapshot?locale=th&path=' + path, expected=404)
    finally:
        post(owner, 'market/staff/articles', {**article, 'state': 'archived'}, csrf)
    get(owner, 'market/articles/' + slug, expected=404)
    assert get(owner, 'market/search?locale=th&q=' + slug)['items'] == []


def check_guide_search_and_language(page: Page, owner: httpx.Client, csrf: str, locales, suffix: str):
    ref = 'game-topup'
    with app.state.engine.connect() as db:
        translations = {row['locale']: row for row in db.execute(text("""SELECT locale,slug,title,state
            FROM localized_content WHERE entity='guide' AND reference=:ref"""), {'ref': ref}).mappings()}
    localized = [locale for locale in locales if locale['code'] != 'th']
    vacant = next((locale for locale in localized if locale['code'] not in translations), None)
    target = vacant or next((locale for locale in localized if translations[locale['code']]['state'] == 'PUBLISHED'), None)
    assert target, 'QA needs a vacant guide locale or an existing published guide translation'
    code = target['code']
    alias = ('คู่มือ-' + suffix) if vacant else translations[code]['slug']
    title = ('Synthetic reviewed guide ' + suffix) if vacant else translations[code]['title']
    draft = {'entity': 'guide', 'reference': ref, 'locale': code, 'source_locale': 'th', 'slug': alias,
             'title': title, 'description': 'Isolated guide translation proof', 'seo_title': title,
             'seo_description': 'Isolated guide translation proof', 'body': 'Synthetic translated step', 'image_alt': ''}
    try:
        if vacant:
            version = 0
            for stage in ('DRAFT', 'TRANSLATED', 'REVIEW_REQUIRED', 'APPROVED', 'PUBLISHED'):
                version = post(owner, 'market/staff/translations', {**draft, 'state': stage, 'expected_version': version}, csrf)['version']
        page.goto(URL + f'/v4/{code}/?q=' + quote(title if vacant else alias))
        result = page.locator('.search-results').locator(f'a[href="/v4/{code}/guides/{quote(alias, safe="")}"]')
        expect(result).to_contain_text(title)
        result.click()
        expect(page.get_by_role('heading', level=1)).to_have_text(title)
        if vacant:
            expect(page.locator('main ol li')).to_have_text('Synthetic translated step')
        page.locator('.language-control>button').click()
        page.locator('.language-list button').filter(has_text='ไทย').first.click()
        thai = get(owner, 'market/render-snapshot?locale=th&path=guides/' + ref)
        expect(page).to_have_url(URL + '/v4/th/' + quote(thai['canonical_path'], safe='/'))
        expect(page.get_by_role('heading', level=1)).to_have_text(thai['guide']['title'])
        page.locator('.language-control>button').click()
        page.locator('.language-list button').filter(has_text=target['nativeName']).first.click()
        expect(page).to_have_url(URL + f'/v4/{code}/guides/{quote(alias, safe="")}')
        expect(page.get_by_role('heading', level=1)).to_have_text(title)
    finally:
        if vacant:
            with app.state.engine.begin() as db:
                db.execute(text("""DELETE FROM localized_content WHERE entity='guide' AND reference=:ref AND locale=:locale AND slug=:slug"""),
                           {'ref': ref, 'locale': code, 'slug': alias})


def check_faq_search_anchor(page: Page, owner: httpx.Client):
    reference = 'help-game-topup'
    anchor = 'faq-' + reference
    snapshot = get(owner, 'market/render-snapshot?locale=th&path=faq')
    thai, = [answer for answer in snapshot['faq'] if answer['id'] == reference]
    title = (thai.get('translation') or {}).get('title') or thai['question']
    query = quote(thai['question'])
    results = get(owner, f'market/search?locale=th&q={query}')
    hit, = [item for item in results['items'] if item['kind'] == 'faq' and item['ref'] == reference]
    assert hit['route'] == {'path': '/faq', 'hash': '#' + anchor}
    page.goto(URL + '/v4/th/?q=' + query)
    result = page.locator(f'.search-results a[href="/v4/th/faq#{anchor}"]')
    expect(result).to_contain_text(title)
    result.click()
    expect(page).to_have_url(URL + '/v4/th/faq#' + anchor)
    target = page.locator('#' + anchor)
    expect(target.get_by_role('heading')).to_have_text(title)
    page.wait_for_function("(id) => document.getElementById(id)?.contains(document.activeElement)", arg=anchor)
    expect(target.get_by_role('heading')).to_be_in_viewport()
    page.locator('.language-control>button').click()
    page.locator('.language-list button').filter(has_text='English').first.click()
    expect(page).to_have_url(URL + '/v4/en/faq#' + anchor)
    english, = [answer for answer in get(owner, 'market/render-snapshot?locale=en&path=faq')['faq']
                if answer['id'] == reference]
    expected = (english.get('translation') or {}).get('title') or english['question']
    expect(target.get_by_role('heading')).to_have_text(expected)


def check_package_search_anchor(page: Page, owner: httpx.Client):
    game = package = None
    for item in get(owner, 'market/catalog')['games']:
        detail = get(owner, f"market/games/{item['id']}")
        if detail['packages']:
            game, package = detail, detail['packages'][0]
            break
    assert game and package, 'The isolated test catalog needs a publicly available live game package'
    reference = str(package['id'])
    anchor = 'package-' + reference
    results = get(owner, 'market/search?' + urlencode({'locale': 'th', 'q': reference}))
    hit, = [item for item in results['items'] if item['kind'] == 'package' and item['ref'] == reference]
    assert hit['route']['hash'] == '#' + anchor
    href = '/v4/th' + hit['route']['path']
    if hit['route'].get('query'):
        href += '?' + urlencode(hit['route']['query'])
    href += '#' + anchor
    purchases = []

    def record(request):
        path = urlsplit(request.url).path
        if request.method == 'POST' and path in {'/api/v1/game-quote', '/api/v1/game-order',
                                                 '/api/v1/game-orders', '/api/v1/order', '/api/v1/mock-orders'}:
            purchases.append(path)

    page.on('request', record)
    try:
        page.goto(URL + '/v4/th/?q=' + reference)
        result = page.locator(f'.search-results a[href="{href}"]')
        expect(result).to_contain_text(package['name'])
        result.click()
        expect(page).to_have_url(URL + href)
        expect(page.get_by_role('heading', level=1)).to_have_text(game['name'])
        target = page.locator('#' + anchor)
        expect(target).to_contain_text(package['name'])
        expect(target).to_be_in_viewport()
        page.wait_for_function("(id) => document.getElementById(id)?.contains(document.activeElement)", arg=anchor)
        expect(page.get_by_label('UID', exact=False)).to_have_count(0)
        english = get(owner, 'market/render-snapshot?' +
                      urlencode({'locale': 'en', 'path': f"games/{game['id']}", 'source_ref': '1'}))
        expected = URL + '/v4/en/' + quote(english['canonical_path'], safe='/')
        if english['canonical_path'] == 'games/' + str(game['id']):
            expected += '?source_ref=1'
        page.locator('.language-control>button').click()
        page.locator('.language-list button').filter(has_text='English').first.click()
        expect(page).to_have_url(expected + '#' + anchor)
        expect(target).to_contain_text(package['name'])
        expect(page.get_by_label('UID', exact=False)).to_have_count(0)
        assert purchases == [], purchases
    finally:
        page.remove_listener('request', record)


def main():
    manifest = Path(__file__).resolve().parents[2] / 'frontend/src/locales/manifest.json'
    locales = json.loads(manifest.read_text(encoding='utf8'))
    suffix = uuid4().hex[:10]
    email = 'language-' + suffix + '@example.test'
    password = 'SyntheticLanguage123!'
    with httpx.Client(base_url=URL, headers={'Origin': URL}) as owner, httpx.Client(base_url=URL, headers={'Origin': URL}) as buyer:
        admin = post(owner, 'login', {'email': 'admin@local.test', 'password': 'LocalAdmin123!'})['user']
        register(buyer, email, password)
        sku = 'I18N-' + suffix.upper()
        pid = post(owner, 'shop/staff/products', {'sku': sku, 'name': 'Synthetic language checkout', 'game': 'Fixture', 'category': 'license',
                    'description': 'Synthetic isolated fixture', 'platform': 'Local', 'region': 'Test', 'warranty': 'Fixture warranty',
                    'resale_record': 'SYNTHETIC', 'cost': 100, 'price': 1000, 'state': 'published', 'featured': True}, admin['csrf'])['id']
        post(owner, f'shop/staff/products/{pid}/stock', {'codes': ['SYNTHETIC-' + suffix]}, admin['csrf'])
        # Simulate a reviewed source only inside the harness-guarded PG55432 fixture database.
        with app.state.engine.begin() as db:
            db.execute(text("UPDATE shop_products SET content_origin='admin',publication_verified=true WHERE id=:id"), {'id': pid})
        version = 0
        alias = 'produkt-' + suffix
        draft = {'entity': 'product', 'reference': str(pid), 'locale': 'de', 'source_locale': 'th', 'slug': alias,
                 'title': 'Geprüfte Testübersetzung', 'description': 'Isolierte Testdaten', 'seo_title': 'Geprüfte Testübersetzung',
                 'seo_description': 'Nur isolierte Testdaten', 'body': '', 'image_alt': ''}
        for state in ['DRAFT','TRANSLATED','REVIEW_REQUIRED','APPROVED','PUBLISHED']:
            version = post(owner, 'market/staff/translations', {**draft, 'state': state, 'expected_version': version}, admin['csrf'])['version']
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=r'C:\Program Files\Google\Chrome\Application\chrome.exe')
            try:
                page = browser.new_page(viewport={'width': 390, 'height': 900})
                check_shop_recommendations(page, sku, alias, draft['title'], suffix)
                page.close()
                page = browser.new_page(viewport={'width': 390, 'height': 900})
                assert page.request.post(URL + '/api/v1/login', data={'email': email, 'password': password}, headers={'Origin': URL}).ok
                page.goto(URL + '/v4/th/shop?q=' + sku + '#cart-title')
                page.get_by_role('button', name='เพิ่มลงตะกร้า', exact=True).click()
                coupon = page.locator('[aria-labelledby="cart-title"] input[maxlength="40"]')
                coupon.fill('KEEP-ME')
                for locale in [*locales[1:], locales[0]]:
                    page.locator('.language-control>button').click()
                    page.locator('.language-list button').filter(has_text=locale['nativeName']).first.click()
                    expect(page).to_have_url(URL + f"/v4/{locale['code']}/shop?q=" + sku + '#cart-title')
                    expect(coupon).to_have_value('KEEP-ME')
                    assert page.locator('html').get_attribute('dir') == locale['dir']
                    assert page.locator('html').get_attribute('lang') == locale['htmlLang']
                    assert page.request.get(URL + '/api/v1/me').json()['user']['email'] == email
                cart = get(buyer, 'shop/cart')
                assert cart['items'][0]['id'] == pid and cart['items'][0]['quantity'] == 1
                assert get(buyer, 'wallet')['balance'] == 5000
                page.goto(URL + '/v4/de/shop/' + sku)
                expect(page).to_have_url(URL + '/v4/de/shop/' + alias)
                expect(page.locator('h1')).to_have_text(draft['title'])
                page.locator('.language-control>button').click()
                page.locator('.language-list button').filter(has_text='ไทย').first.click()
                expect(page).to_have_url(URL + '/v4/th/shop/' + sku + '?source_ref=1')
                expect(page.locator('h1')).to_have_text('Synthetic language checkout')
                page.locator('.language-control>button').click()
                page.locator('.language-list button').filter(has_text='Deutsch').first.click()
                expect(page).to_have_url(URL + '/v4/de/shop/' + alias)
                expect(page.locator('h1')).to_have_text(draft['title'])
                check_editorial_routes(page, owner, admin['csrf'], suffix)
                check_guide_search_and_language(page, owner, admin['csrf'], locales, suffix)
                check_faq_search_anchor(page, owner)
                check_package_search_anchor(page, owner)
            finally:
                browser.close()
    print('PASS 14 locales preserve query, hash, coupon, authenticated account, server cart and THB Test Wallet; isolated fixture database')
    print('PASS reviewed German localized slug and translated detail return to original Thai SKU/name without changing source identifiers')
    print('PASS in-stock Shop recommendations link to the Thai source SKU and reviewed German alias, and hide while filtering by SKU')
    print('PASS isolated news direct entry, search click-through, archive removal, Thai guide content and unknown editorial snapshots')
    print('PASS first-party guide search opens reviewed locale content and both language changes preserve the source guide')
    print('PASS public FAQ search focuses the correct answer and preserves its stable anchor when changing locale')
    print('PASS live published package opens its read-only game detail anchor, preserves locale navigation, and issues no quote or order request')


if __name__ == '__main__':
    main()
