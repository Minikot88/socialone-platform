"""Prove fixtures cannot escape the isolated rehearsal into normal publication."""
from uuid import uuid4

import pytest
from sqlalchemy import text
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login, product_fixture
from test_postgres_runtime import create_customer

from app.database.connection import database_url
from app.main import app
from app.publication import fixture_mode


def test_fixture_publication_and_direct_purchase_fail_closed(client, monkeypatch):
    admin = admin_login(client)
    assert client.get('/api/v1/ready').headers['X-SocialOne-Fixtures'] == '1'
    pid, product = product_fixture(client, admin, reviewed=False)
    # QA regression products may support isolated checkout exercises, but are
    # not part of the public customer catalog or its direct product routes.
    assert pid not in [p['id'] for p in client.get('/api/v1/shop/products').json()['products']]
    assert client.get(f"/api/v1/shop/products/{product['sku']}").status_code == 404
    quote_path = f'/api/v1/shop/products/{pid}/checkout-quote'
    assert client.get(quote_path).status_code == 403
    with monkeypatch.context() as env:
        env.setenv('SOCIALONE_FIXTURES', '0')
        assert client.get('/api/v1/ready').headers['X-SocialOne-Fixtures'] == '0'
        assert pid not in [p['id'] for p in client.get('/api/v1/shop/products').json()['products']]
        post(client, 'shop/staff/products', {**product, 'publication_verified': True}, admin['csrf'], 409)
        normal = {**product, 'sku': 'LICENSE-' + uuid4().hex[:10].upper(), 'name': 'Licensed local record',
                  'resale_record': 'Owner reviewed distribution permission', 'publication_verified': False}
        post(client, 'shop/staff/products', normal, admin['csrf'], 409)
        post(client, 'shop/staff/products', {**normal, 'publication_verified': True}, admin['csrf'], 409)
        saved = post(client, 'shop/staff/products', {**normal, 'publication_verified': True, 'state': 'draft'}, admin['csrf'])
        assert all(p['id'] != saved['id'] for p in client.get('/api/v1/shop/products').json()['products'])
        customer = create_customer(client)
        assert client.get(quote_path).status_code == 404
        # Unverified rehearsal is denied before any product lookup, regardless of the supplied id.
        for denied_id in (pid, saved['id'], 999999999999):
            post(client, f'shop/products/{denied_id}/checkout', {'request_id': str(uuid4())}, customer['csrf'], 403)
        post(client, f'shop/cart/{pid}', {'quantity': 1}, customer['csrf'], 404)


def test_editorial_provenance_and_assets_review(isolated_catalog_client, monkeypatch):
    client = isolated_catalog_client
    admin = admin_login(client)
    slug = 'review-' + uuid4().hex[:10]
    article = {'slug': slug, 'title': 'Fixture release', 'summary': 'Test', 'body': 'Test', 'category': 'news',
               'source_url': 'https://example.test/news', 'verified': True, 'state': 'published'}
    post(client, 'market/staff/articles', article, admin['csrf'])
    with monkeypatch.context() as env:
        env.setenv('SOCIALONE_FIXTURES', '0')
        assert client.get('/api/v1/market/articles/' + slug).status_code == 404
        post(client, 'market/staff/articles', {**article, 'publication_verified': True}, admin['csrf'], 409)
        # A published record cannot be rewritten through the editor, even when the
        # incoming payload looks like a harmless draft update under the same slug.
        post(client, 'market/staff/articles', {**article, 'title': 'Changed without review', 'state': 'draft'},
             admin['csrf'], 409)
        saved_article, = client.get('/api/v1/market/staff/articles', params={'slug': slug}).json()['articles']
        assert saved_article['title'] == article['title']
        post(client, 'admin-center/bulk/content', {'ids': [slug]}, admin['csrf'])
        post(client, 'market/staff/articles', {**article, 'title': 'Revised archived draft', 'state': 'draft'},
             admin['csrf'])
        saved_article, = client.get('/api/v1/market/staff/articles', params={'slug': slug}).json()['articles']
        assert saved_article['title'] == 'Revised archived draft'
        assert saved_article['state'] == 'draft'
    pid, _ = product_fixture(client, admin, sku='LICENSE-' + uuid4().hex[:10].upper(), reviewed=True)
    with app.state.engine.begin() as db:
        db.execute(text("""UPDATE shop_products
            SET content_origin='admin', publication_verified=true
            WHERE id=:id"""), {'id': pid})
    body = {'entity': 'product', 'reference': str(pid), 'role': 'cover', 'url': 'https://24term.in.th/images/cover.webp',
            'source_url': 'https://24term.in.th/developer', 'alt': 'Cover reviewed by administrator',
            'license_note': 'Synthetic permission record in isolated rehearsal only', 'status': 'pending'}
    post(client, 'market/staff/assets', {**body, 'url': 'http://127.0.0.1/private'}, admin['csrf'], 422)
    post(client, 'market/staff/assets', body, admin['csrf'])
    assert next(p for p in client.get('/api/v1/shop/products').json()['products'] if p['id'] == pid)['image'] is None
    post(client, 'market/staff/assets', {**body, 'status': 'approved'}, admin['csrf'])
    assert next(p for p in client.get('/api/v1/shop/products').json()['products'] if p['id'] == pid)['image'] == body['url']
    post(client, 'market/staff/assets', {**body, 'status': 'disabled'}, admin['csrf'])
    assert next(p for p in client.get('/api/v1/shop/products').json()['products'] if p['id'] == pid)['image'] is None


def test_fixture_mode_requires_the_fresh_18015_rehearsal(monkeypatch):
    monkeypatch.setenv('SOCIALONE_REHEARSAL', '1')
    monkeypatch.setenv('SOCIALONE_FIXTURES', '1')
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setenv('SOCIALONE_DATABASE_URL', 'postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_r2_rehearsal')
    assert fixture_mode()

    monkeypatch.setenv('SOCIALONE_DATABASE_URL', 'postgresql+psycopg://socialone_app:unused@postgres:5432/socialone_db')
    assert not fixture_mode()
    monkeypatch.setenv('SOCIALONE_DATABASE_URL', 'postgresql+psycopg://socialone_app:unused@127.0.0.1:55432/socialone_restore_v4')
    assert not fixture_mode()
    monkeypatch.setenv('SOCIALONE_DATABASE_URL', 'postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_db')
    assert not fixture_mode()
    monkeypatch.setenv('SOCIALONE_DATABASE_URL', 'postgresql+psycopg://socialone_app:unused@database.example:55433/socialone_r2_rehearsal')
    assert not fixture_mode()

    monkeypatch.setenv('SOCIALONE_DATABASE_URL', 'not-a-url')
    assert not fixture_mode()
    monkeypatch.setenv('SOCIALONE_DATABASE_URL', 'postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_r2_rehearsal?sslmode=disable')
    assert not fixture_mode()
    monkeypatch.setenv('SOCIALONE_DATABASE_URL', 'postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_r2_rehearsal')
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18014')
    assert not fixture_mode()
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setenv('SOCIALONE_REHEARSAL', '0')
    assert not fixture_mode()
    monkeypatch.setenv('SOCIALONE_REHEARSAL', '1')
    monkeypatch.setenv('SOCIALONE_FIXTURES', '0')
    assert not fixture_mode()


def test_database_url_accepts_only_approved_local_targets(monkeypatch):
    monkeypatch.setenv('SOCIALONE_REHEARSAL', '1')
    monkeypatch.setenv('SOCIALONE_HTTP_PORT', '18015')
    monkeypatch.setenv('SOCIALONE_DATABASE_URL', 'postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_r2_rehearsal')
    assert database_url().database == 'socialone_r2_rehearsal'
    monkeypatch.setenv('SOCIALONE_MIGRATION_DATABASE_URL', 'postgresql+psycopg://socialone_migrator:unused@localhost:55433/socialone_r2_rehearsal')
    assert database_url('SOCIALONE_MIGRATION_DATABASE_URL').username == 'socialone_migrator'

    monkeypatch.setenv('SOCIALONE_DATABASE_URL', 'postgresql+psycopg://socialone_app:unused@postgres:5432/socialone_db')
    assert database_url().database == 'socialone_db'
    for value in (
        'postgresql+psycopg://socialone_app:unused@127.0.0.1:55432/socialone_restore_v4',
        'postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_db',
        'postgresql+psycopg://socialone_app:unused@127.0.0.1:55434/socialone_r2_rehearsal',
        'postgresql+psycopg://socialone_app:unused@remote.example:55433/socialone_r2_rehearsal',
        'postgresql+psycopg://other:unused@127.0.0.1:55433/socialone_r2_rehearsal',
        'postgresql+psycopg://socialone_app:unused@postgres:55433/socialone_db',
        'postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_r2_rehearsal?sslmode=disable',
        'postgresql://socialone_app:unused@127.0.0.1:55433/socialone_r2_rehearsal',
    ):
        monkeypatch.setenv('SOCIALONE_DATABASE_URL', value)
        with pytest.raises(RuntimeError):
            database_url()


def test_existing_quarantine_preserves_financial_records(client):
    with app.state.engine.connect() as db:
        assert db.scalar(text("SELECT count(*) FROM publication_quarantine q JOIN shop_products p ON p.id::text=q.reference WHERE q.entity='product' AND p.state='published' AND NOT(p.content_origin='admin' AND p.publication_verified)")) == 0
        assert db.scalar(text('SELECT count(*) FROM users u LEFT JOIN (SELECT user_id,sum(amount) AS total FROM ledger GROUP BY user_id) l ON u.id=l.user_id WHERE u.balance<>coalesce(l.total,0)')) == 0
