"""Database-backed negative cases for stock, editorial publication and account boundaries."""
from uuid import uuid4

import pytest
from sqlalchemy import text
from sqlalchemy.dialects import postgresql
from test_commerce_runtime import checkout_quote, post
from test_postgres_runtime import create_customer

from app.api.v1.shop import public_product_query
from app.main import app
from app.publication import fixture_mode


def admin_login(client):
    return client.post('/api/v1/login', json={'email': 'admin@local.test', 'password': 'LocalAdmin123!'}).json()['user']


def product_fixture(client, owner, **changes):
    if not fixture_mode():
        raise RuntimeError('Synthetic reviewed product fixtures require the isolated QA 18015 rehearsal')
    reviewed = changes.pop('reviewed', False)
    product = {'sku': 'LICENSE-' + uuid4().hex[:12].upper(), 'name': 'Synthetic regression product', 'game': 'Rehearsal',
               'category': 'license', 'description': 'Synthetic inventory', 'platform': 'Local', 'region': 'Test',
               'warranty': 'Original terms', 'resale_record': 'QA_SAMPLE_FIXTURE_V1', 'price': 1500, 'cost': 500,
               'state': 'published', 'featured': True, 'publication_verified': False, **changes}
    product_id = post(client, 'shop/staff/products', product, owner['csrf'])['id']
    if reviewed:
        with app.state.engine.begin() as db:
            result = db.execute(text("""UPDATE shop_products
                SET content_origin='admin', publication_verified=true
                WHERE id=:id"""), {'id': product_id})
            if result.rowcount != 1:
                raise AssertionError('reviewed synthetic product fixture update failed')
    return product_id, product


def test_product_fixture_requires_verified_qa_runtime(monkeypatch):
    monkeypatch.setattr('test_marketplace_runtime.fixture_mode', lambda: False)

    def fail_if_api_called(*_args, **_kwargs):
        raise AssertionError('QA API must not be called')

    monkeypatch.setattr('test_marketplace_runtime.post', fail_if_api_called)

    with pytest.raises(RuntimeError, match='isolated QA 18015 rehearsal'):
        product_fixture(object(), {'csrf': 'unused'})


def test_product_fixture_defaults_to_unreviewed_and_does_not_promote(monkeypatch):
    monkeypatch.setattr('test_marketplace_runtime.fixture_mode', lambda: True)
    payloads = []

    def capture(_client, _path, product, _csrf):
        payloads.append(product)
        return {'id': 17}

    monkeypatch.setattr('test_marketplace_runtime.post', capture)
    product_id, _ = product_fixture(object(), {'csrf': 'unused'})
    assert product_id == 17
    assert payloads[0]['publication_verified'] is False


def test_customer_product_projection_marks_only_reserved_sample_metadata():
    sql = str(public_product_query(customer_visible_only=True).compile(
        dialect=postgresql.dialect(), compile_kwargs={'literal_binds': True},
    ))
    assert "resale_record IN ('SYNTHETIC', 'QA_SAMPLE_FIXTURE_V1')" in sql


def test_unreviewed_test_origin_product_stays_hidden_from_customer_catalog(isolated_catalog_client):
    owner = admin_login(isolated_catalog_client)
    product_id, product = product_fixture(isolated_catalog_client, owner, reviewed=False)
    assert all(item['id'] != product_id for item in isolated_catalog_client.get('/api/v1/shop/products').json()['products'])
    assert isolated_catalog_client.get(f"/api/v1/shop/products/{product['sku']}").status_code == 404


@pytest.fixture
def isolated_published_product(isolated_catalog_client):
    """Keep this regression product inside the QA transaction and archive it on failure."""
    owner = admin_login(isolated_catalog_client)
    product_id, product = product_fixture(isolated_catalog_client, owner, featured=False, reviewed=True)
    try:
        yield isolated_catalog_client, owner, product_id, product
    finally:
        cleanup_owner = admin_login(isolated_catalog_client)
        archived = post(
            isolated_catalog_client,
            'shop/staff/products',
            {**product, 'state': 'archived', 'featured': False},
            cleanup_owner['csrf'],
        )
        if archived['id'] != product_id:
            raise AssertionError('regression fixture cleanup id mismatch')


def login_customer(client, account):
    return client.post('/api/v1/login', json={'email': account['email'], 'password': 'OnlyForLocalTest123!'}).json()['user']


def test_inventory_duplicate_batch_wishlist_delivery_and_price_boundaries(
    isolated_published_product, monkeypatch
):
    client, owner, pid, product = isolated_published_product
    account = create_customer(client)
    # Keep the buyer solvent after the first sale so the second request reaches
    # the sold-out branch rather than the earlier affordability check.
    post(client, 'payment', {'amount': 5000, 'channel': 'demo-wallet', 'request_id': str(uuid4())}, account['csrf'])
    code = 'SYNTH-' + uuid4().hex
    path = f'shop/staff/products/{pid}/stock'
    # Registration replaced the shared TestClient cookie with the customer
    # session; restore the admin session before authenticated stock writes.
    owner = admin_login(client)
    post(client, path, {'codes': [code]}, owner['csrf'])
    post(client, path, {'codes': ['NEW-' + uuid4().hex, code]}, owner['csrf'], 409)
    post(client, path, {'codes': ['   ']}, owner['csrf'], 422)
    post(client, 'shop/staff/products/9999999/stock', {'codes': ['UNUSED']}, owner['csrf'], 404)
    assert next(p for p in client.get('/api/v1/shop/staff/products').json()['products'] if p['id'] == pid)['stock'] == 1
    user = login_customer(client, account)
    visible_fixture = next(
        item for item in client.get('/api/v1/shop/products').json()['products'] if item['id'] == pid
    )
    assert visible_fixture['is_sample'] is True
    assert client.get(f"/api/v1/shop/products/{product['sku']}").json()['is_sample'] is True
    post(client, f'shop/products/{pid}/wishlist', {'enabled': True}, user['csrf'])
    assert pid in client.get('/api/v1/shop/wishlist').json()['ids']
    post(client, f'shop/products/{pid}/wishlist', {'enabled': False}, user['csrf'])
    post(client, 'shop/products/9999999/wishlist', {'enabled': True}, user['csrf'], 404)
    confirm = {'request_id': str(uuid4()), 'quote_hash': checkout_quote(client, pid)['quote_hash']}
    with monkeypatch.context() as patch:
        patch.setenv('SOCIALONE_DEMO', '0')
        post(client, f'shop/products/{pid}/checkout', confirm, user['csrf'], 403)
    with monkeypatch.context() as patch:
        patch.delenv('SOCIALONE_SHOP_KEY')
        post(client, f'shop/products/{pid}/checkout', confirm, user['csrf'], 503)
    bought = post(client, f'shop/products/{pid}/checkout', confirm, user['csrf'])
    assert post(client, f'shop/products/{pid}/checkout', confirm, user['csrf']) == bought
    assert client.get(f"/api/v1/shop/orders/{bought['id']}/delivery").json()['code'] == code
    before = client.get('/api/v1/wallet').json()['balance']
    assert post(client, f'shop/products/{pid}/checkout', {**confirm, 'request_id': str(uuid4())}, user['csrf'], 409) == {
        'error': 'สินค้าหมด',
    }
    assert client.get('/api/v1/wallet').json()['balance'] == before
    owner = admin_login(client)
    post(client, 'shop/staff/products', {**product, 'state': 'archived', 'warranty': 'Changed future terms'}, owner['csrf'])
    post(client, path, {'codes': ['ARCHIVED-' + uuid4().hex]}, owner['csrf'], 404)
    user = login_customer(client, account)
    assert client.get(f'/api/v1/shop/products/{pid}/checkout-quote').status_code == 404
    assert post(client, f'shop/products/{pid}/checkout', confirm, user['csrf']) == bought
    assert next(o for o in client.get('/api/v1/shop/orders').json()['orders'] if o['id'] == bought['id'])['warranty'] == 'Original terms'


def test_editorial_state_machine_follows_notices_and_ownership(client):
    customer = create_customer(client)
    post(client, 'market/preferences', {'game_updates': True, 'restock': False}, customer['csrf'])
    assert client.get('/api/v1/market/preferences').json()['restock'] is False
    post(client, 'market/follows', {'game': 'Synthetic Game', 'enabled': True}, customer['csrf'])
    assert 'synthetic game' in client.get('/api/v1/market/follows').json()['games']
    post(client, 'market/follows', {'game': 'Synthetic Game', 'enabled': False}, customer['csrf'])
    post(client, 'market/notifications/read', {}, customer['csrf'])
    slug = 'regression-' + uuid4().hex[:12]
    article = {'slug': slug, 'title': 'Synthetic editorial item', 'summary': 'Synthetic summary',
               'body': '<script>displayed as plain text</script>', 'category': 'news', 'game': '', 'verified': False, 'state': 'draft'}
    post(client, 'market/staff/articles', article, customer['csrf'], 403)
    owner = admin_login(client)
    post(client, 'market/staff/articles', {**article, 'verified': True}, owner['csrf'], 422)
    post(client, 'market/staff/articles', {**article, 'category': 'skin'}, owner['csrf'], 422)
    post(client, 'market/staff/articles', {**article, 'state': 'scheduled'}, owner['csrf'], 422)
    post(client, 'market/staff/articles', article, owner['csrf'])
    assert client.get(f'/api/v1/market/articles/{slug}').status_code == 404
    post(client, 'market/staff/articles', {**article, 'state': 'published'}, owner['csrf'])
    assert client.get(f'/api/v1/market/articles/{slug}').json()['body'] == article['body']
    saved_article, = client.get('/api/v1/market/staff/articles', params={'slug': slug}).json()['articles']
    assert saved_article['slug'] == slug and saved_article['state'] == 'published'
    assert 'faq' in client.get('/api/v1/market/help').json()
    assert 'games' in client.get('/api/v1/market/catalog').json()
    post(client, 'market/staff/articles', {**article, 'state': 'archived'}, owner['csrf'])
    assert client.get(f'/api/v1/market/articles/{slug}').status_code == 404
    with app.state.engine.connect() as db:
        assert db.scalar(text('SELECT count(*) FROM audit_log WHERE subject=:slug'), {'slug': slug}) >= 3


def test_account_benefits_are_persisted_and_private(client):
    first = create_customer(client)
    assert client.get('/api/v1/market/account/benefits').json()['activity_points'] == 0
    post(client, 'checkin', {}, first['csrf'])
    assert post(client, 'checkin', {}, first['csrf'])['recorded'] is False
    benefits = client.get('/api/v1/market/account/benefits').json()
    assert benefits['activity_points'] == 1 and benefits['checked_in_today']
    create_customer(client)
    other = client.get('/api/v1/market/account/benefits').json()
    assert other['activity_points'] == 0 and other['referral_code'] != benefits['referral_code']
    admin_login(client)
    assert client.get('/api/v1/market/account/benefits').status_code == 403
