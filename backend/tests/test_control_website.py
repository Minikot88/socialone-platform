"""Exercise actual authorization, concurrency and reversible website publication on QA PostgreSQL."""
import pytest
from pydantic import ValidationError
from sqlalchemy import text
from test_admin_center import grant
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

from app.api.v1.website import Website
from app.main import app

SITE = 'admin-center/website'
PUBLIC = '/api/v1/website'


@pytest.mark.parametrize('data', [
    {'brand': {'logo_url': 'javascript:alert(1)'}},
    {'brand': {'favicon_url': '//untrusted.test/a.ico'}},
    {'brand': {'logo_url': '/v4/../private.png'}},
    {'brand': {'logo_url': 'https://untrusted.test/a.png'}},
    {'brand': {'logo_url': '/v4/assets/other.exe'}},
    {'brand': {'name': ' '}},
    {'hero': {'link': '/admin'}},
    {'hero': {'link': 'https://unknown.test'}},
    {'contact': {'facebook_url': 'https://private:abc@unknown.test/'}},
    {'contact': {'email': 'invalid'}},
    {'contact': {'facebook_url': 'https://example.org/share?private=example'}},
    {'appearance': {'default_locale': 'unknown'}},
    {'markets': {'games': 'false'}},
    {'announcement': {'enabled': True}},
    {'announcement': {'starts_at': '2030-12-12T10:00:00Z','ends_at': '2030-12-10T10:00:00Z'}},
    {'home': {'featured_game_ids': ['1','1']}},
    {'unexpected': 'test'},
])
def test_reject_invalid_website(data):
    with pytest.raises(ValidationError):
        Website.model_validate(data)


def test_only_site_managers_may_change_website(client):
    assert client.get('/api/v1/'+SITE).status_code == 401
    user = create_customer(client)
    assert client.get('/api/v1/'+SITE).status_code == 403
    grant(client, user, ['support', 'publish'])
    staff = login_customer(client, user)
    assert 'website' not in client.get('/api/v1/admin-center/menus').json()['controls']
    post(client, SITE, {'action': 'preview', 'value': {}, 'version': 0}, staff['csrf'], 403)
    assert client.get('/api/v1/'+SITE).status_code == 403


def test_published_site_rolls_back_and_conflicts_are_atomic(client):
    owner = admin_login(client)
    initial = client.get(PUBLIC).json()
    csrf = owner['csrf']
    old = initial['version']
    draft = {'brand': {'name': 'QA owner control', 'logo_url': '/v4/assets/brand.png'},
             'hero': {'link': '/games'}, 'contact': {'line_url': 'https://line.me/owner'},
             'markets': {'games': False, 'social': False, 'accounts': False, 'gear': False, 'membership': False}}
    request = {'version': old, 'value': draft}
    assert post(client, SITE, {**request, 'action': 'preview'}, csrf)['value']['brand']['name'] == 'QA owner control'
    assert client.get(PUBLIC).json() == initial
    post(client, SITE, {**request, 'action': 'publish'}, csrf, 422)
    publish = {**request, 'action': 'publish', 'confirm': True}
    try:
        saved = post(client, SITE, publish, csrf)
        assert saved['version'] == old + 1 and saved['history'][0]['actor'] == owner['id']
        post(client, SITE, publish, csrf, 409)
        post(client, SITE, {'action':'rollback','confirm':True,'target_version':old+1,'version':old+1}, csrf, 422)
        assert client.get(PUBLIC).json()['value'] == saved['value']
        for path in ('game-store','services','market/game-accounts/listings','affiliate/offers?type=gear',
                     'affiliate/offers?type=membership','market/render-snapshot?path=games/1'):
            assert client.get('/api/v1/'+path).status_code == 404
        for path in ('order','game-quote','game-order'):
            post(client, path, {}, csrf, 404)
        maintenance = post(client, SITE, {'action':'publish','confirm':True,'version':old+1,
                                        'value':{'maintenance':{'enabled':True,'message':'QA maintenance'}}}, csrf)
        assert maintenance['version'] == old+2
        post(client, 'shop/cart-reserve', {}, csrf, 503)
        assert client.get('/api/v1/'+SITE).status_code == 200
    finally:
        latest = client.get('/api/v1/'+SITE).json()
        if latest['version'] > old and latest['history'][0]['actor'] == owner['id']:
            post(client, SITE, {'version': latest['version'], 'action': 'rollback', 'target_version': old, 'confirm': True}, csrf)
    assert client.get(PUBLIC).json()['value'] == initial['value']
    with app.state.engine.connect() as db:
        assert db.scalar(text("""SELECT count(*) FROM audit_log WHERE actor_id=:actor AND action='website_rollback'
            AND subject=:version"""), {'actor': owner['id'], 'version': str(old+3)}) == 1


def test_staff_cannot_authorize_discount_without_finance(client):
    staff = create_customer(client)
    grant(client, staff, ['users'])
    staff = login_customer(client, staff)
    body = {'id': 'qa-test-tier', 'label': 'QA', 'discount': 1, 'confirmed': True}
    post(client, 'admin-center/membership', body, staff['csrf'], 403)
    owner = admin_login(client)
    post(client, 'admin-center/membership', {**body, 'confirmed': False}, owner['csrf'], 422)
    post(client, 'admin-center/promotions', {'confirmed': False, 'code':'TEST', 'discount':1, 'active':1}, owner['csrf'], 422)
    post(client, 'admin-center/bulk/promotions', {'ids':['TEST']}, owner['csrf'], 422)

