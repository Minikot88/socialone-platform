"""Contract rejection cases: malformed upstream data must never become sellable data."""
import pytest

import term24


@pytest.mark.parametrize('payload', [None, [], {'currency': 'USD', 'balance': '1'},
                                     {'currency': 'THB', 'balance': '-1'}, {'currency': 'THB', 'balance': True}])
def test_balance_rejects_ambiguous_currency_and_amount(payload):
    with pytest.raises(term24.ProviderError):
        term24.wallet(payload)


@pytest.mark.parametrize('payload', [None, [], {'product_code': 'X', 'name': 'Fixture', 'product_type': 'game', 'popular': 1},
                                     {'product_code': 'X', 'name': '', 'product_type': 'game'},
                                     {'product_code': False, 'name': 'Fixture', 'product_type': 'game'}])
def test_products_require_identifiable_typed_fields(payload):
    with pytest.raises(term24.ProviderError):
        term24.product(payload)


@pytest.mark.parametrize('status,payload', [
    (200, None), (200, {'success': True, 'statusCode': 201, 'code': 'OK', 'data': []}),
    (200, {'success': True, 'statusCode': 200, 'code': 'OK', 'message': 1, 'data': []}),
    (200, {'success': True, 'statusCode': 200, 'code': 'UNKNOWN', 'data': []}),
    (500, {'success': False, 'statusCode': 500, 'code': 'SOMETHING_NEW'}),
])
def test_unknown_or_inconsistent_envelope_fails_closed(status, payload):
    with pytest.raises(term24.ProviderError):
        term24.envelope(status, payload)


def test_legacy_rate_limit_and_malformed_envelope():
    with pytest.raises(term24.ProviderError, match='RATE_LIMITED'):
        term24.legacy_envelope(429, {})
    with pytest.raises(term24.ProviderError, match='INVALID_LEGACY_RESPONSE'):
        term24.legacy_envelope(200, {'statusCode': 200, 'message': 'OK', 'timestamp': False, 'data': []})


@pytest.mark.parametrize('payload', [
    {'id': '1', 'status': 'new-state'}, {'id': '1', 'order_id': '2', 'status': 'success'},
    {'id': '1', 'status': 'success', 'refunded': 'yes'},
])
def test_order_status_never_guesses_unknown_state_or_refund(payload):
    with pytest.raises(term24.ProviderError):
        term24.order_state(payload)


@pytest.mark.parametrize('legacy', [False, True])
def test_catalog_rejects_duplicate_product_after_filtered_cashcard(monkeypatch, legacy):
    adapter = term24.Term24ReadOnly()
    game = {'product_code': '1', 'name': 'Game', 'product_type': 'game'}
    cashcard = {**game, 'name': 'Cashcard', 'product_type': 'cashcard'}
    calls = []

    def request(path, action=None, legacy=False):
        calls.append(path)
        if path.endswith('/products'):
            return [cashcard, game]
        return {'product': game, 'product_detail': []}

    monkeypatch.setattr(adapter, 'request', request)

    with pytest.raises(term24.ProviderError, match='DUPLICATE_PRODUCT'):
        adapter.catalog(legacy=legacy)

    assert calls == ['/products' if legacy else '/api/v1/products']


def test_v2_services_reject_duplicate_id_with_conflicting_rates(monkeypatch):
    adapter = term24.Term24ReadOnly()
    row = {'service': 1, 'name': 'Fixture', 'category': 'Games', 'type': 'Package',
           'min': '1', 'max': '1', 'rate': '5.25'}
    monkeypatch.setattr(adapter, 'request', lambda path, action: [row, {**row, 'service': '1', 'rate': '6.25'}])

    with pytest.raises(term24.ProviderError, match='DUPLICATE_SERVICE'):
        adapter.compatibility('services')
