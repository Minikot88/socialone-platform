"""First-party administration and public projection for outbound affiliate offers."""
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from pydantic import ValidationError
from test_commerce_runtime import post
from test_marketplace_runtime import admin_login, login_customer
from test_postgres_runtime import create_customer

from app.api.v1.affiliate import (
    AffiliateOfferInput,
    _image_rights_publishable,
    allowed_destination,
    allowed_source,
)


def offer_payload(**changes):
    return {
        'type': 'gear', 'provider_name': 'Synthetic affiliate network', 'provider_product_id': 'MERCHANT-SKU-1',
        'title': 'Synthetic headset listing', 'category': 'audio',
        'brand': 'Synthetic brand', 'merchant': 'Synthetic merchant',
        'description': 'Synthetic affiliate offer for local QA.', 'price_minor': 9900,
        'currency': 'THB', 'region': 'TH', 'platforms': ['PC'],
        'original_price_minor': None, 'discount_percent': None,
        'availability': 'unknown', 'availability_checked_at': None,
        'specifications': {'connection': 'wired'}, 'features': ['Synthetic feature'],
        'subscription_period': None, 'renewal_terms': None, 'cancellation_info': None,
        'source_name': 'Synthetic merchant catalog', 'source_url': 'https://merchant.example/item/1',
        'last_updated': '2026-12-10T00:00:00Z',
        'destination_url': 'https://go.example/item/1?ref=synthetic', **changes,
    }


def test_affiliate_offer_validates_domain_fields_and_currency():
    item = AffiliateOfferInput.model_validate(offer_payload())
    assert item.type == 'gear'
    with pytest.raises(ValidationError):
        AffiliateOfferInput.model_validate(offer_payload(type='store_credit'))
    with pytest.raises(ValidationError):
        AffiliateOfferInput.model_validate(offer_payload(currency='baht'))
    with pytest.raises(ValidationError):
        AffiliateOfferInput.model_validate(offer_payload(type='membership'))
    with pytest.raises(ValidationError):
        AffiliateOfferInput.model_validate(offer_payload(price_minor=8000, original_price_minor=10000,
                                                         discount_percent=10.0))
    valid_discount = AffiliateOfferInput.model_validate(offer_payload(price_minor=8000, original_price_minor=10000,
                                                                       discount_percent=20.0))
    assert valid_discount.discount_percent == 20.0


@pytest.mark.parametrize('url', [
    'http://go.example/item', 'https://user:pass@go.example/item',
    'https://127.0.0.1/item', 'https://127.1/item', 'https://2130706433/item',
    'https://0x7f000001/item', 'https://localhost/item',
    'https://go.example:8443/item',
])
def test_affiliate_destinations_reject_unsafe_or_non_allowlisted_urls(monkeypatch, url):
    monkeypatch.setenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS', 'go.example,merchant.example')
    with pytest.raises((ValidationError, ValueError)):
        AffiliateOfferInput.model_validate(offer_payload(destination_url=url))


def test_affiliate_destination_requires_exact_host_allowlist(monkeypatch):
    monkeypatch.setenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS', 'GO.EXAMPLE, merchant.example')
    monkeypatch.setenv('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS', 'merchant.example')
    assert allowed_destination('https://go.example/offer?ref=approved')
    assert allowed_source('https://merchant.example/item/1')
    assert not allowed_source('https://go.example/item/1')
    assert not allowed_destination('https://sub.go.example/offer')
    assert not allowed_destination('https://go.example.attacker.invalid/offer')
    monkeypatch.delenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS')
    assert not allowed_destination('https://go.example/offer')


def test_affiliate_image_requires_rights_evidence(monkeypatch):
    monkeypatch.setenv('SOCIALONE_AFFILIATE_IMAGE_ALLOWED_HOSTS', 'images.example,merchant.example')
    with pytest.raises(ValidationError):
        AffiliateOfferInput.model_validate(offer_payload(image_url='https://images.example/gear.jpg'))
    item = AffiliateOfferInput.model_validate(offer_payload(
        image_url='https://images.example/gear.jpg', image_rights_note='Authorized product image use',
        image_rights_source_url='https://merchant.example/legal/image-use',
        image_rights_checked_at='2026-12-10T00:00:00Z'))
    assert item.image_url is not None
    now = datetime.now(timezone.utc)
    valid_rights = {'image_url': item.image_url, 'image_rights_note': item.image_rights_note,
                    'image_rights_source_url': item.image_rights_source_url,
                    'image_rights_checked_at': now - timedelta(days=1), 'image_rights_expires_at': now + timedelta(days=1)}
    assert _image_rights_publishable(valid_rights)
    assert not _image_rights_publishable({**valid_rights, 'image_rights_expires_at': now - timedelta(seconds=1)})
    assert not _image_rights_publishable({**valid_rights, 'image_url': 'https://unlisted.example/gear.jpg'})


def test_affiliate_admin_requires_distinct_publisher_and_public_hides_drafts(client, monkeypatch):
    token = uuid4().hex
    source_host = f'{token}.merchant.example'
    destination_host = f'{token}.go.example'
    destination_url = f'https://{destination_host}/item/1?ref=synthetic'
    payload = offer_payload(provider_product_id=token, source_url=f'https://{source_host}/item/1',
                            destination_url=destination_url)
    monkeypatch.setenv('SOCIALONE_AFFILIATE_ALLOWED_HOSTS', destination_host)
    monkeypatch.setenv('SOCIALONE_AFFILIATE_SOURCE_ALLOWED_HOSTS', source_host)

    def search_inventory():
        with monkeypatch.context() as inventory_env:
            inventory_env.setenv('SOCIALONE_FIXTURES', '0')
            response = client.get('/api/v1/market/search-inventory')
        assert response.status_code == 200, response.text
        return response.json()['sitemaps']

    owner = admin_login(client)
    creator = create_customer(client)
    owner = admin_login(client)
    role = post(client, 'admin/role', {'name': 'Affiliate editor ' + uuid4().hex,
                                      'permissions': ['catalog', 'publish']}, owner['csrf'])
    post(client, 'admin/role-assignment', {'id': creator['id'], 'role_id': role['id']}, owner['csrf'])
    reviewer = create_customer(client)
    owner = admin_login(client)
    reviewer_role = post(client, 'admin/role', {'name': 'Affiliate reviewer ' + uuid4().hex,
                                               'permissions': ['publish']}, owner['csrf'])
    post(client, 'admin/role-assignment', {'id': reviewer['id'], 'role_id': reviewer_role['id']}, owner['csrf'])
    creator = login_customer(client, creator)

    draft = post(client, 'affiliate/staff/offers', payload, creator['csrf'])
    assert draft['state'] == 'draft'
    empty_inventory = search_inventory()
    assert 'th' in empty_inventory
    assert all(f'/v4/{code}/offers/gear' not in paths for code, paths in empty_inventory.items())
    public = client.get('/api/v1/affiliate/offers')
    assert public.status_code == 200, public.text
    assert public.json()['offers'] == []
    assert client.get(f"/api/v1/affiliate/offers/{draft['id']}").status_code == 404
    submission = post(client, f"affiliate/staff/offers/{draft['id']}/review", {}, creator['csrf'])
    assert client.post(f"/api/v1/affiliate/staff/reviews/{submission['id']}/decision",
                       json={'decision': 'approve'}, headers={'X-CSRF-Token': creator['csrf']}).status_code == 403
    assert client.get('/api/v1/affiliate/offers').json()['offers'] == []

    revised_payload = {**payload, 'title': 'Synthetic revised headset listing'}
    post(client, f"affiliate/staff/offers/{draft['id']}", revised_payload, creator['csrf'])
    reviewer = login_customer(client, reviewer)
    stale = client.post(f"/api/v1/affiliate/staff/reviews/{submission['id']}/decision",
                        json={'decision': 'approve'}, headers={'X-CSRF-Token': reviewer['csrf']})
    assert stale.status_code == 409
    creator = login_customer(client, creator)
    submission = post(client, f"affiliate/staff/offers/{draft['id']}/review", {}, creator['csrf'])

    reviewer = login_customer(client, reviewer)
    post(client, f"affiliate/staff/reviews/{submission['id']}/decision",
         {'decision': 'approve'}, reviewer['csrf'])
    public = client.get('/api/v1/affiliate/offers?type=gear')
    assert public.status_code == 200
    inventory = search_inventory()
    assert '/v4/th/offers/gear' in inventory['th']
    assert all(f'/v4/{code}/offers/gear' in paths for code, paths in inventory.items())
    offer, = public.json()['offers']
    assert offer['id'] == draft['id']
    assert offer['destination_url'] == destination_url
    assert offer['title'] == 'Synthetic revised headset listing'
    assert offer['featured'] is False
    assert set(offer) == {
        'id', 'type', 'featured', 'provider_name', 'provider_product_id', 'title', 'category', 'brand', 'merchant', 'description',
        'price_minor', 'original_price_minor', 'discount_percent', 'currency', 'availability',
        'region', 'platforms', 'specifications', 'features', 'subscription_period', 'renewal_terms',
        'cancellation_info', 'source_name', 'source_url', 'last_updated', 'destination_url', 'image_url',
    }
    assert client.get(f"/api/v1/affiliate/offers/{draft['id']}").json()['offer'] == offer
    assert client.get('/api/v1/affiliate/offers?type=membership').json()['offers'] == []
