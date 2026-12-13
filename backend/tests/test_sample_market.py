"""Pure-double checks for simulated market sample lifecycle and storefront projection."""
from datetime import datetime, timezone

from app.sample_accounts import sample_listings
from app.sample_market import list_samples, verified_target
from app.sample_offers import sample_offers


class _Rows(list):
    def mappings(self):
        return self


class _SampleDB:
    def __init__(self, rows=(), overlays=()):
        self.rows = list(rows)
        self.overlays = list(overlays)

    def execute(self, statement, params):
        sql = str(statement)
        if 'FROM data_samples' in sql:
            return _Rows(row for row in self.rows if row['entity_type'] == params['kind'])
        if 'FROM market_merchandising' in sql:
            ids = set(params['ids'])
            return _Rows(row for row in self.overlays
                         if row['entity_type'] == params['kind'] and row['entity_id'] in ids)
        raise AssertionError(f'unexpected SQL in pure-double test: {sql}')


def _account_code_samples():
    return sample_listings({
        'game_id': None, 'currency': None, 'rank': None, 'min_price_minor': None, 'max_price_minor': None,
        'min_level': None, 'max_level': None, 'min_skin_count': None, 'max_skin_count': None,
        'q': None, 'offset': 0, 'limit': 1000,
    }, page=1)['items']


def test_code_samples_are_labeled_and_have_no_real_contact_or_merchant_destination():
    db = _SampleDB()
    account = list_samples(db, 'game_account')[0]
    affiliate = list_samples(db, 'affiliate_gear')[0]
    assert account['is_sample'] and account['sample_status'] == 'sample'
    assert account['seller_contact_url'] is None
    assert isinstance(account['updated_at'], datetime)
    assert affiliate['is_sample'] and affiliate['sample_status'] == 'sample'
    assert affiliate['destination_url'] is None
    assert affiliate['source_url'] is None
    assert affiliate['price_minor'] > 0
    assert isinstance(affiliate['updated_at'], datetime)


def test_archived_or_converted_reserved_examples_disappear_from_public_lists():
    account_id = _account_code_samples()[0]['id']
    affiliate_id = sample_offers('gear')[0]['id']
    db = _SampleDB(rows=[
        {'id': account_id, 'entity_type': 'game_account', 'title': 'Archived listing', 'description': 'sample',
         'price_minor': 1, 'game_id': None, 'state': 'archived', 'converted_id': None, 'version': 2,
         'updated_at': datetime.now(timezone.utc)},
        {'id': affiliate_id, 'entity_type': 'affiliate_gear', 'title': 'Converted offer', 'description': 'sample',
         'price_minor': 1, 'game_id': None, 'state': 'converted', 'converted_id': '900', 'version': 3,
         'updated_at': datetime.now(timezone.utc)},
    ])
    assert all(row['id'] != account_id for row in list_samples(db, 'game_account'))
    assert all(row['id'] != affiliate_id for row in list_samples(db, 'affiliate_gear'))
    archived = next(row for row in list_samples(db, 'game_account', include_inactive=True) if row['id'] == account_id)
    assert archived['state'] == 'archived' and archived['version'] == 2


def test_database_sample_and_merchandising_overlay_are_merged_without_fulfillment_fields():
    sample_id = 8_800_000_000_000_001
    db = _SampleDB(
        rows=[{'id': sample_id, 'entity_type': 'affiliate_membership', 'title': 'Illustrative plan',
               'description': 'Approved sample only', 'price_minor': 2500, 'game_id': None,
               'state': 'active', 'converted_id': None, 'version': 4,
               'updated_at': datetime(2026, 12, 12, tzinfo=timezone.utc)}],
        overlays=[{'entity_type': 'affiliate_membership', 'entity_id': str(sample_id), 'visible': True,
                   'category': 'sample_plans', 'sort_order': -1, 'featured': True, 'visible_from': None}],
    )
    sample = next(row for row in list_samples(db, 'affiliate_membership') if row['id'] == sample_id)
    assert sample['category'] == 'sample_plans'
    assert (sample['sort_order'], sample['featured'], sample['version']) == (-1, True, 4)
    assert sample['destination_url'] is None and sample['is_sample'] is True
    assert sample['sample_status_label'] and sample['can_purchase'] is False


def test_inactive_or_future_merchandising_overlays_do_not_leak_public_samples():
    sample_id = sample_offers('membership')[0]['id']
    db = _SampleDB(overlays=[
        {'entity_type': 'affiliate_membership', 'entity_id': str(sample_id), 'visible': False,
         'category': None, 'sort_order': 0, 'featured': False, 'visible_from': None},
    ])
    assert all(row['id'] != sample_id for row in list_samples(db, 'affiliate_membership'))
    hidden = next(row for row in list_samples(db, 'affiliate_membership', include_inactive=True) if row['id'] == sample_id)
    assert hidden['visible'] is False
    assert not verified_target(db, 'product', '42')
    assert not verified_target(db, 'affiliate_gear', 'not-an-id')


def test_scheduled_sample_is_hidden_until_visibility_time():
    sample_id = sample_offers('gear')[0]['id']
    future = datetime(2099, 1, 1, tzinfo=timezone.utc)
    db = _SampleDB(overlays=[
        {'entity_type': 'affiliate_gear', 'entity_id': str(sample_id), 'visible': True,
         'category': 'scheduled', 'sort_order': 0, 'featured': True, 'visible_from': future},
    ])
    assert all(row['id'] != sample_id for row in list_samples(db, 'affiliate_gear'))
    scheduled = next(row for row in list_samples(db, 'affiliate_gear', include_inactive=True)
                     if row['id'] == sample_id)
    assert scheduled['visible_from'] == future and scheduled['featured'] is True


def test_dynamic_game_account_sample_has_filters_and_contact_disabled():
    sample_id = 8_800_000_000_000_002
    db = _SampleDB(rows=[{
        'id': sample_id, 'entity_type': 'game_account', 'title': 'Example account',
        'description': 'No actual account', 'price_minor': 120000, 'game_id': None,
        'state': 'active', 'converted_id': None, 'version': 1,
        'updated_at': datetime(2026, 12, 12, tzinfo=timezone.utc),
    }])
    sample = next(row for row in list_samples(db, 'game_account') if row['id'] == sample_id)
    assert sample['currency'] == 'THB'
    assert sample['seller_contact_url'] is None and sample['can_contact'] is False
    assert sample['price_minor'] == 120000 and sample['state'] == 'active'
