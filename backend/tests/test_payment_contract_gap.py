from uuid import UUID

import httpx
import pytest

from app.providers.payment_sandbox import OmiseSandbox, PaymentVerificationError
from app.test_deposits import validate_charge


@pytest.mark.parametrize(
    ('source_changes', 'valid'),
    [
        pytest.param({}, True, id='coherent-source'),
        pytest.param({'amount': 5001}, False, id='source-amount-mismatch'),
        pytest.param({'amount': '5000'}, False, id='source-amount-string'),
        pytest.param({'currency': 'USD'}, False, id='source-currency-mismatch'),
        pytest.param({'livemode': True}, False, id='live-source-flag'),
        pytest.param({'id': 'src_fixture'}, False, id='live-source-id'),
        pytest.param({'object': 'card'}, False, id='wrong-source-object'),
        pytest.param({'type': 'mobile_banking_scb'}, False, id='source-method-mismatch'),
    ],
)
def test_retrieved_charge_must_have_a_matching_test_source(tmp_path, source_changes, valid):
    reference = UUID('1a75f0b1-7b3c-4644-b8fd-88040b505913')
    row = {'merchant': 'account_test_fixture', 'charge_id': 'chrg_test_fixture',
           'amount': 5000, 'currency': 'THB', 'method': 'promptpay', 'reference': reference}
    source = {'object': 'source', 'type': 'promptpay', 'id': 'src_test_fixture',
              'amount': 5000, 'currency': 'thb', 'livemode': False, **source_changes}
    charge = {'object': 'charge', 'id': row['charge_id'], 'amount': row['amount'],
              'currency': 'THB', 'livemode': False, 'status': 'successful', 'paid': True,
              'refunded_amount': 0, 'metadata': {'socialone_reference': str(reference)},
              'source': source}
    key_file = tmp_path / 'fixture-key'
    key_file.write_text('skey_test_fixture')

    def respond(request):
        assert request.method == 'GET'
        assert str(request.url) == 'https://api.omise.co/charges/chrg_test_fixture'
        return httpx.Response(200, json=charge)

    adapter = OmiseSandbox(key_file, transport=httpx.MockTransport(respond))
    try:
        retrieved = adapter.retrieve_charge(row['charge_id'])
    finally:
        adapter.close()

    if valid:
        validate_charge(row, retrieved, row['merchant'])
    else:
        with pytest.raises(PaymentVerificationError):
            validate_charge(row, retrieved, row['merchant'])


@pytest.mark.parametrize('field', ['amount', 'refunded_amount'])
def test_retrieved_charge_rejects_boolean_minor_unit_amounts(tmp_path, field):
    reference = UUID('f91dd6c1-bdb8-44d3-8a8d-805fdd5a2914')
    row = {'merchant': 'account_test_fixture', 'charge_id': 'chrg_test_fixture',
           'amount': 1, 'currency': 'THB', 'method': 'promptpay', 'reference': reference}
    charge = {'object': 'charge', 'id': row['charge_id'], 'amount': 1,
              'currency': 'THB', 'livemode': False, 'status': 'successful', 'paid': True,
              'refunded_amount': 0, 'metadata': {'socialone_reference': str(reference)},
              'source': {'object': 'source', 'type': 'promptpay', 'id': 'src_test_fixture',
                         'amount': 1, 'currency': 'THB', 'livemode': False}}
    charge[field] = True
    key_file = tmp_path / 'fixture-key'
    key_file.write_text('skey_test_fixture')
    requests = []
    expected_url = 'https://api.omise.co/charges/chrg_test_fixture'

    def respond(request):
        requests.append((request.method, str(request.url)))
        assert request.method == 'GET'
        assert str(request.url) == expected_url
        return httpx.Response(200, json=charge)

    adapter = OmiseSandbox(key_file, transport=httpx.MockTransport(respond))
    try:
        retrieved = adapter.retrieve_charge(row['charge_id'])
    finally:
        adapter.close()

    with pytest.raises(PaymentVerificationError):
        validate_charge(row, retrieved, row['merchant'])
    assert requests == [('GET', expected_url)]
