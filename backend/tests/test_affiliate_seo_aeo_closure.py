"""Offline contracts for Affiliate collection metadata and sitemap parity."""

from contextlib import contextmanager
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.api.v1 import international


class Row(dict):
    __getattr__ = dict.__getitem__


class Result(list):
    def mappings(self):
        return self

    def all(self):
        return self

    def first(self):
        return self[0] if self else None

    def tuples(self):
        return self


class CatalogMetadata:
    def __init__(self):
        self.locales = [Row(code=code, html_lang=code, published=published) for code, published in
                        [('de', False), ('en', True), ('fr', True), ('th', True)]]
        self.translations = [
            Row(entity='page', reference='offers/gear', locale='en', slug='gear', seo_title='Reviewed gear title'),
            Row(entity='page', reference='offers/gear', locale='de', slug='gear', seo_title='Reviewed German gear title'),
            Row(entity='page', reference='offers/membership', locale='th', slug='membership', seo_title='Reviewed Thai membership title'),
        ]
        self.redirects = []
        self.policies = []

    def scalar(self, statement, params):
        assert 'FROM locale_settings WHERE code=' in str(statement)
        return any(row.code == params['code'] for row in self.locales)

    def scalars(self, statement, params=None):
        sql = str(statement)
        if sql == 'SELECT source_path FROM seo_redirects':
            return [row.source_path for row in self.redirects]
        if sql == 'SELECT path FROM search_page_policy WHERE NOT include_in_sitemap':
            return [row.path for row in self.policies if not row.include_in_sitemap]
        assert 'FROM market_articles' in sql
        return []

    def execute(self, statement, params=None):
        sql = str(statement)
        if 'FROM locale_settings' in sql:
            return Result(row for row in self.locales if row.published or 'WHERE published' not in sql)
        if 'FROM localized_content' in sql:
            if params is None:
                return Result(self.translations)
            if 'locale IN (:locale' in sql:
                return Result(row for row in self.translations if row.locale in ('th', params['locale']))
            return Result((row.locale, row.slug) for row in self.translations
                          if (row.entity, row.reference) == (params['entity'], params['reference']))
        if 'FROM seo_redirects' in sql:
            return Result(row for row in self.redirects if params is None or row.source_path == params['path'])
        if 'FROM search_page_policy' in sql:
            return Result(self.policies)
        assert 'FROM shop_products' in sql
        return Result()


@pytest.fixture
def metadata(monkeypatch):
    catalog = CatalogMetadata()

    @contextmanager
    def marketplace(_request, *, public):
        assert public
        yield catalog, None

    monkeypatch.setattr(international, 'marketplace', marketplace)
    monkeypatch.setattr(international, 'fixture_mode', lambda: False)
    monkeypatch.setattr(international, 'market_enabled', lambda _db, _key: False)
    monkeypatch.setattr(international.affiliate, 'public_offers_from_connection',
                        lambda _db, _request, market, *, limit: iter([{'type': market}]))
    monkeypatch.setattr(international.affiliate, 'public_offers_for_request',
                        lambda _request, market: [{'type': market, 'title': 'Synthetic verified offer'}])
    return catalog


def snapshot(locale, path):
    return international.render_snapshot(SimpleNamespace(), locale=locale, path=path, shop_sku=None)


def test_inventory_and_snapshots_use_the_same_reviewed_locales(metadata):
    inventory = international.published_paths(metadata, SimpleNamespace())
    gear = 'offers/gear'
    membership = 'offers/membership'
    assert {path for result in inventory.values() for path in result['sitemap'] if '/offers/' in path} == {
        '/v4/th/offers/gear', '/v4/en/offers/gear', '/v4/th/offers/membership',
    }
    english_gear = snapshot('en', gear)
    assert english_gear['canonical_path'] == gear
    assert english_gear['search_published'] is True
    assert english_gear['translation']['seo_title'] == 'Reviewed gear title'
    assert english_gear['alternates'] == snapshot('th', gear)['alternates'] == [
        {'lang': 'en', 'code': 'en', 'path': gear}, {'lang': 'th', 'code': 'th', 'path': gear},
    ]
    english_membership = snapshot('en', membership)
    assert english_membership['translation'] is None
    assert english_membership['search_published'] is False
    assert english_membership['alternates'] == []
    assert snapshot('th', membership)['translation']['seo_title'] == 'Reviewed Thai membership title'


def test_redirected_and_excluded_locales_stay_out_of_alternates_and_sitemap(metadata):
    gear = 'offers/gear'
    metadata.policies.append(Row(path='/v4/en/offers/gear', include_in_sitemap=False, emit_schema=False))
    assert '/v4/en/offers/gear' not in international.published_paths(metadata, SimpleNamespace())['en']['sitemap']
    assert snapshot('th', gear)['alternates'] == [{'lang': 'th', 'code': 'th', 'path': gear}]
    assert snapshot('en', gear)['alternates'] == []
    metadata.redirects.append(Row(source_path='/v4/th/offers/gear', target_path='/v4/th/', status=308))
    assert '/v4/th/offers/gear' not in international.published_paths(metadata, SimpleNamespace())['th']['canonical']
    assert snapshot('th', gear)['redirect']['status'] == 308


@pytest.mark.parametrize('fixture,offers', [
    (True, [{'type': 'gear', 'title': 'Synthetic verified offer'}]),
    (False, [{'type': 'gear', 'title': 'Labelled sample', 'is_sample': True}]),
    (False, []),
])
def test_fixtures_empty_and_sample_only_collections_have_no_public_metadata(metadata, monkeypatch, fixture, offers):
    monkeypatch.setattr(international, 'fixture_mode', lambda: fixture)
    monkeypatch.setattr(international.affiliate, 'public_offers_for_request', lambda _request, _market: offers)
    result = snapshot('th', 'offers/gear')
    assert result['affiliate_offers'] == offers
    assert result['search_published'] is False
    assert result['alternates'] == []
    assert result['seo_policy'] == {'include_in_sitemap': False, 'emit_schema': False}


def test_request_sitemap_skips_sample_only_markets(metadata, monkeypatch):
    def public_offers(_db, _request, market, *, limit):
        assert limit == 1
        if market == 'gear':
            yield {'type': market, 'is_sample': True}
        else:
            yield {'type': market}

    monkeypatch.setattr(international.affiliate, 'public_offers_from_connection', public_offers)
    inventory = international.published_paths(metadata, SimpleNamespace())
    assert {path for result in inventory.values() for path in result['sitemap'] if '/offers/' in path} == {
        '/v4/th/offers/membership',
    }


@pytest.mark.parametrize('path,permitted', [('offers/gear', True), ('offers/membership', True), ('offers', False)])
def test_staff_translation_route_accepts_exact_affiliate_page_references(metadata, monkeypatch, path, permitted):
    class StaffPermissionCheck(Exception):
        pass

    @contextmanager
    def marketplace(_request, *, public=False, permission=None):
        if not public:
            assert permission == 'support'
            raise StaffPermissionCheck
        yield metadata, None

    monkeypatch.setattr(international, 'marketplace', marketplace)
    body = international.Translation(entity='page', reference=path, locale='en', slug='gear',
                                     title='Affiliate market', description='Compare catalog entries',
                                     seo_title='Affiliate market', seo_description='Compare catalog entries',
                                     state='DRAFT', expected_version=0)
    if permitted:
        with pytest.raises(StaffPermissionCheck):
            international.save_translation(SimpleNamespace(), body)
    else:
        with pytest.raises(HTTPException) as error:
            international.save_translation(SimpleNamespace(), body)
        assert error.value.status_code == 422
