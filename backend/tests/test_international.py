from uuid import uuid4

from sqlalchemy import text
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login, product_fixture
from test_postgres_runtime import create_customer

from app.main import app


def translation(reference='home', **changes):
    return {'entity': 'page', 'reference': reference, 'locale': 'en', 'source_locale': 'th',
            'slug': 'home', 'title': 'SocialOne games', 'description': 'Reviewed marketplace description',
            'seo_title': 'SocialOne gaming marketplace', 'seo_description': 'Reviewed source catalog and test wallet',
            'state': 'DRAFT', 'expected_version': 0, **changes}


def test_account_locale_is_owned_csrf_protected_and_does_not_modify_wallet(client):
    one = create_customer(client)
    before = client.get('/api/v1/wallet').json()['balance']
    post(client, 'market/account/locale', {'locale': 'ar'}, '', 403)
    post(client, 'market/account/locale', {'locale': 'ar'}, one['csrf'])
    assert client.get('/api/v1/market/account/locale').json()['locale'] == 'ar'
    assert post(client, 'market/account/locale', {'locale': 'zh-Hant'}, one['csrf'])['locale'] == 'zh-hant'
    assert client.get('/api/v1/wallet').json()['balance'] == before
    other = create_customer(client)
    assert client.get('/api/v1/market/account/locale').json()['locale'] == 'th'
    post(client, 'market/account/locale', {'locale': 'zz'}, other['csrf'], 404)


def test_translation_review_versions_and_history(client):
    customer = create_customer(client)
    post(client, 'market/staff/translations', translation(), customer['csrf'], 403)
    admin = admin_login(client)
    # Isolate this unique language/page combination from other rehearsal runs.
    ref = 'guides'
    with app.state.engine.connect() as db:
        row = db.execute(text("SELECT state,version FROM localized_content WHERE entity='page' AND reference='guides' AND locale='de'")).mappings().first()
    version = row['version'] if row else 0
    body = translation(ref, locale='de', slug='guides', expected_version=version)
    if row:
        version = post(client, 'market/staff/translations', body, admin['csrf'])['version']
        body['expected_version'] = version
    post(client, 'market/staff/translations', {**body, 'state': 'PUBLISHED'}, admin['csrf'], 409)
    version = post(client, 'market/staff/translations', body, admin['csrf'])['version']
    post(client, 'market/staff/translations', body, admin['csrf'], 409)
    for state in ['TRANSLATED','REVIEW_REQUIRED','APPROVED','PUBLISHED']:
        if state == 'APPROVED':
            post(client, 'market/staff/translations', {**body, 'title': 'Changed during approval',
                 'state': state, 'expected_version': version}, admin['csrf'], 409)
        version = post(client, 'market/staff/translations', {**body, 'state': state, 'expected_version': version}, admin['csrf'])['version']
    post(client, 'market/staff/translations', {**body, 'title': 'Changed after review', 'state': 'PUBLISHED', 'expected_version': version}, admin['csrf'], 409)
    with app.state.engine.connect() as db:
        assert db.scalar(text("SELECT count(*) FROM translation_history WHERE entity='page' AND reference='guides' AND locale='de'")) >= 5
    post(client, 'market/staff/translations', {**body, 'expected_version': version}, admin['csrf'])


def test_redirects_reject_external_private_and_cycles(client):
    admin = admin_login(client)
    source = '/v4/th/old-' + uuid4().hex[:8]
    post(client, 'market/staff/redirects', {'source_path': source, 'target_path': 'https://example.test'}, admin['csrf'], 422)
    post(client, 'market/staff/redirects', {'source_path': source, 'target_path': '/v4/th/wallet'}, admin['csrf'], 422)
    post(client, 'market/staff/redirects', {'source_path': source, 'target_path': '/v4/th/games'}, admin['csrf'])
    post(client, 'market/staff/redirects', {'source_path': '/v4/th/games', 'target_path': source}, admin['csrf'], 409)
    result = client.get('/api/v1/market/render-snapshot', params={'locale': 'th', 'path': source.split('/')[-1]})
    assert result.json()['redirect']['target_path'] == '/v4/th/games'


def test_anonymous_render_snapshot_has_no_private_or_test_data(client, monkeypatch):
    monkeypatch.setenv('SOCIALONE_FIXTURES', '0')
    response = client.get('/api/v1/market/render-snapshot?locale=ja')
    assert response.status_code == 200
    snapshot = response.json()
    assert snapshot['fixtures'] is False
    assert all(g['source'] == 'live' for g in snapshot['catalog']['games'])
    assert all(s['source'] == '24social' for s in snapshot['catalog']['services'])
    assert len(snapshot['locales']) == 14
    with app.state.engine.connect() as db:
        test_ids = set(db.scalars(text("SELECT id FROM shop_products WHERE content_origin='test'")))
    assert not (test_ids & {p['id'] for p in snapshot['shop']['products']})
    def keys(obj):
        if isinstance(obj, dict):
            return set(obj).union(*(keys(v) for v in obj.values()))
        if isinstance(obj, list):
            return set().union(*(keys(v) for v in obj))
        return set()
    assert not (keys(snapshot) & {'cost','balance','ciphertext','csrf','email'})
    assert 'noindex' in response.headers['X-Robots-Tag']
    assert client.get('/api/v1/market/render-snapshot?locale=xx').status_code == 404
    assert client.get('/api/v1/market/render-snapshot?path=wallet').status_code == 404
    assert client.get('/api/v1/market/render-snapshot?path=games/not-found').status_code == 404


def test_reviewed_product_alias_preserves_source_sku_price_and_private_boundary(isolated_catalog_client):
    client = isolated_catalog_client
    admin = admin_login(client)
    pid, product = product_fixture(client, admin, sku='LICENSE-' + uuid4().hex[:10].upper(), reviewed=True)
    # Publication is simulated only in the physically isolated fixture database.
    with app.state.engine.begin() as db:
        db.execute(text("UPDATE shop_products SET content_origin='admin',publication_verified=true WHERE id=:id"), {'id': pid})
    slug = 'produkt-' + uuid4().hex[:10]
    body = translation(str(pid), entity='product', locale='de', slug=slug, title='Geprüfter Produkttitel')
    version = 0
    for state in ['DRAFT','TRANSLATED','REVIEW_REQUIRED','APPROVED','PUBLISHED']:
        version = post(client, 'market/staff/translations', {**body, 'state': state, 'expected_version': version}, admin['csrf'])['version']
    response = client.get('/api/v1/market/render-snapshot', params={'locale': 'de', 'path': 'shop/' + slug})
    assert response.status_code == 200, response.text
    snapshot = response.json()
    assert snapshot['detail']['name'] == body['title']
    assert snapshot['detail']['sku'] == product['sku'] and snapshot['detail']['price'] == product['price']
    assert snapshot['canonical_path'] == 'shop/' + slug
    assert snapshot['fixtures'] is True and snapshot['alternates'] == []
    inventory = client.get('/api/v1/market/search-inventory').json()
    assert inventory == {'sitemaps': {}}
    assert snapshot['translation']['seo_title'] == body['seo_title']
    original = next(p for p in client.get('/api/v1/shop/products').json()['products'] if p['id'] == pid)
    assert original['name'] == product['name']
    same = client.get('/api/v1/market/render-snapshot', params={'locale': 'de', 'path': 'shop/' + product['sku']}).json()
    assert same['canonical_path'] == 'shop/' + slug
    conflict = translation('shop', slug=slug, entity='product', locale='de')
    post(client, 'market/staff/translations', conflict, admin['csrf'], 409)
    with app.state.engine.begin() as db:
        db.execute(text("UPDATE shop_products SET state='archived' WHERE id=:id"), {'id': pid})
    assert client.get('/api/v1/market/render-snapshot', params={'locale': 'de', 'path': 'shop/' + slug}).status_code == 404


def test_seo_missing_report_is_measured_and_local_only(client):
    admin_login(client)
    report = client.get('/api/v1/market/staff/seo').json()
    assert report['environment'] == 'LOCAL' and report['public_base_url'] is None
    assert report['indexing'] is False and report['tracking'] is False
    assert len(report['coverage']) == 14
    assert all(r['expected'] >= 11 and r['started'] >= r['published'] for r in report['coverage'])
    assert all(len(row['pending']) + row['published'] == row['expected'] for row in report['coverage'])


def test_search_policy_contract_and_sitemap_filter(client, monkeypatch):
    path = '/v4/th/knowledge'
    policy = {'path': path, 'include_in_sitemap': False, 'emit_schema': True}
    customer = create_customer(client)
    post(client, 'market/staff/seo/policy', policy, customer['csrf'], 403)
    admin = admin_login(client)
    post(client, 'market/staff/seo/policy', policy, '', 403)
    post(client, 'market/staff/seo/policy', {**policy, 'path': '/v4/th/wallet'}, admin['csrf'], 404)
    with app.state.engine.connect() as db:
        old = db.execute(text('SELECT include_in_sitemap,emit_schema FROM search_page_policy WHERE path=:path'),
                         {'path': path}).mappings().first()
    monkeypatch.setenv('SOCIALONE_FIXTURES', '0')
    try:
        post(client, 'market/staff/seo/policy', policy, admin['csrf'])
        paths = client.get('/api/v1/market/search-inventory').json()['sitemaps']['th']
        assert path not in paths and '/v4/th/faq' in paths
        snapshot = client.get('/api/v1/market/render-snapshot?path=knowledge').json()
        assert snapshot['search_published'] and snapshot['alternates'] == []
        assert snapshot['seo_policy'] == {'include_in_sitemap': False, 'emit_schema': True}
    finally:
        if old:
            post(client, 'market/staff/seo/policy', {'path': path, **dict(old)}, admin['csrf'])
        else:
            with app.state.engine.begin() as db:
                db.execute(text('DELETE FROM search_page_policy WHERE path=:path'), {'path': path})


def test_faq_only_overlays_reviewed_text_and_keeps_source(client):
    admin = admin_login(client)
    reference = 'help-test-wallet'
    body = translation(reference, entity='faq', slug=reference, locale='ar',
                       title='كيف يعمل رصيد الاختبار؟', body='يستخدم الموقع رصيدًا تجريبيًا.')
    with app.state.engine.connect() as db:
        version = db.scalar(text("SELECT version FROM localized_content WHERE entity='faq' AND reference=:ref AND locale='ar'"),
                            {'ref': reference}) or 0
    try:
        for state in ['DRAFT', 'TRANSLATED', 'REVIEW_REQUIRED', 'APPROVED', 'PUBLISHED']:
            version = post(client, 'market/staff/translations', {**body, 'state': state, 'expected_version': version}, admin['csrf'])['version']
            response = client.get('/api/v1/market/render-snapshot', params={'locale': 'ar', 'path': 'faq'})
            assert response.status_code == 200, response.text
            item = next(q for q in response.json()['faq'] if q.get('id') == reference)
            assert 'เครดิตทดลอง' in item['answer']
            if state == 'PUBLISHED':
                assert item['translation']['title'] == body['title']
                assert item['translation']['body'] == body['body']
            else:
                assert item.get('translation', {}).get('locale') != 'ar'
    finally:
        post(client, 'market/staff/translations', {**body, 'expected_version': version}, admin['csrf'])


def test_payment_policy_cms_exposes_only_published_metadata(client):
    admin = admin_login(client)
    reference = 'policies/payments'
    body = translation(reference, slug='zahlungen', locale='de', title='Testzahlungen',
                       body='Zahlungen werden mit Testguthaben simuliert.', seo_title='Testzahlungen bei SocialOne')
    with app.state.engine.connect() as db:
        version = db.scalar(text("SELECT version FROM localized_content WHERE entity='page' AND reference=:ref AND locale='de'"),
                            {'ref': reference}) or 0
    try:
        for state in ['DRAFT', 'TRANSLATED', 'REVIEW_REQUIRED', 'APPROVED', 'PUBLISHED']:
            version = post(client, 'market/staff/translations', {**body, 'state': state, 'expected_version': version}, admin['csrf'])['version']
            response = client.get('/api/v1/market/render-snapshot', params={'locale': 'de', 'path': reference})
            assert response.status_code == 200, response.text
            payload = response.json()
            assert payload['canonical_path'] == reference
            if state == 'PUBLISHED':
                assert payload['translation']['seo_title'] == body['seo_title']
            else:
                assert (payload['translation'] or {}).get('locale') != 'de'
    finally:
        post(client, 'market/staff/translations', {**body, 'expected_version': version}, admin['csrf'])
