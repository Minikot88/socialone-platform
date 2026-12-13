"""Exercise shop drafts stay outside normal publication, search and sales."""
from hashlib import sha256
from secrets import token_hex
from types import SimpleNamespace

import pytest
from sqlalchemy import text
from test_postgres_runtime import create_customer

from app import publication
from app.main import app


@pytest.fixture
def shop_exercise(monkeypatch, tmp_path):
    instance, ticket, unrelated = token_hex(16), token_hex(32), token_hex(32)
    monkeypatch.setenv('SOCIALONE_QA_INSTANCE', instance)
    monkeypatch.setattr(publication, 'EXERCISES', tmp_path)
    marker = tmp_path / f'exercise-{instance}.sha256'
    marker.write_text(sha256(ticket.encode()).hexdigest(), encoding='ascii')
    return ticket, unrelated, marker


def test_shop_sku_requires_an_active_18015_exercise(monkeypatch, shop_exercise):
    ticket, unrelated, marker = shop_exercise
    for key, value in {
        'SOCIALONE_REHEARSAL': '1', 'SOCIALONE_FIXTURES': '1', 'SOCIALONE_HTTP_PORT': '18015',
        'SOCIALONE_DATABASE_URL': 'postgresql+psycopg://socialone_app:unused@127.0.0.1:55433/socialone_r2_rehearsal',
    }.items():
        monkeypatch.setenv(key, value)

    def resolve(token):
        return publication.active_exercise_shop_sku(SimpleNamespace(headers={'X-SocialOne-Exercise': token}))

    sku = publication.exercise_shop_sku(ticket)
    assert resolve(ticket) == sku
    assert sku != publication.exercise_shop_sku(unrelated)
    assert sku != publication.exercise_game_code(ticket)
    assert ticket not in sku
    assert resolve(unrelated) is None
    assert resolve('automation') is None
    assert resolve('') is None
    with monkeypatch.context() as main:
        main.setenv('SOCIALONE_HTTP_PORT', '8000')
        assert resolve(ticket) is None
    marker.unlink()
    assert resolve(ticket) is None


def test_exercise_shop_draft_is_read_only_and_hidden_outside_its_ticket(
    isolated_catalog_client, monkeypatch, shop_exercise,
):
    client = isolated_catalog_client
    ticket, unrelated, marker = shop_exercise
    sku = publication.exercise_shop_sku(ticket)
    other_sku = publication.exercise_shop_sku(unrelated)
    with app.state.engine.begin() as db:
        product_ids = {key: db.scalar(text("""INSERT INTO shop_products
            (sku,name,game,category,description,platform,region,warranty,resale_record,price,cost,
             state,featured,content_origin,publication_verified)
            VALUES (:sku,'QA sample gift','QA sample game','gift','QA exercise only','Local','TEST','QA only',
                    'SYNTHETIC FIXTURE',2500,0,'draft',false,'test',false) RETURNING id"""), {'sku': key})
            for key in (sku, other_sku)}

    product_path = '/api/v1/shop/products'
    snapshot_path = '/api/v1/market/render-snapshot'
    snapshot_params = {'locale': 'th', 'path': f'shop/{sku}', 'source_ref': '1'}
    exact_params = {'locale': 'th', 'path': 'shop', 'shop_sku': sku}
    exercise = {'X-SocialOne-Exercise': ticket}

    def assert_hidden(headers):
        response = client.get(product_path, headers=headers)
        assert response.status_code == 200
        assert not {sku, other_sku} & {row['sku'] for row in response.json()['products']}
        assert client.get(f'{product_path}/{sku}', headers=headers).status_code == 404
        assert client.get(snapshot_path, params=snapshot_params, headers=headers).status_code == 404
        exact = client.get(snapshot_path, params=exact_params, headers=headers)
        assert exact.status_code == 200
        assert exact.json()['shop']['products'] == []

    assert_hidden({})
    assert_hidden({'X-SocialOne-Exercise': unrelated})
    assert_hidden({'X-SocialOne-Exercise': 'malformed'})
    listing = client.get(product_path, headers=exercise).json()
    detail = client.get(f'{product_path}/{sku}', headers=exercise)
    assert detail.status_code == 200
    assert detail.headers['Cache-Control'] == 'no-store'
    item = detail.json()
    assert item['sku'] == sku and item['stock'] == 0 and item['is_sample']
    assert item in listing['products']
    assert not {sku, other_sku} & {row['sku'] for row in listing['recommended']}
    assert other_sku not in {row['sku'] for row in listing['products']}
    assert client.get(f'{product_path}/{other_sku}', headers=exercise).status_code == 404
    for params in (snapshot_params, {'locale': 'th', 'path': f'shop/{sku}'}):
        response = client.get(snapshot_path, params=params, headers=exercise)
        assert response.status_code == 200
        snapshot = response.json()
        assert snapshot['detail'] == item
        assert snapshot['canonical_path'] == f'shop/{sku}'
        assert not snapshot['search_published'] and snapshot['alternates'] == []
        assert snapshot['seo_policy'] == {'include_in_sitemap': False, 'emit_schema': False}
        assert ticket not in response.text
    exact = client.get(snapshot_path, params=exact_params, headers=exercise)
    assert exact.json()['shop']['products'] == [item]
    home = client.get(snapshot_path, headers=exercise).json()
    assert sku not in {row['sku'] for row in home['shop']['products']}
    search = client.get('/api/v1/market/search', params={'q': sku}, headers=exercise)
    assert search.status_code == 200 and search.json()['items'] == []
    account = create_customer(client)
    assert client.get(f'{product_path}/{product_ids[sku]}/checkout-quote', headers=exercise).status_code == 404
    cart = client.post(f'/api/v1/shop/cart/{product_ids[sku]}', json={'quantity': 1},
                       headers={**exercise, 'X-CSRF-Token': account['csrf']})
    assert cart.status_code == 404
    with monkeypatch.context() as regression:
        regression.delenv('SOCIALONE_QA_INSTANCE')
        assert_hidden(exercise)
    marker.unlink()
    assert_hidden(exercise)
