import base64
import hashlib
import hmac
from datetime import UTC, datetime

import httpx
import pytest

from app.providers.payment_sandbox import (
    OmiseSandbox,
    PaymentVerificationError,
    verify_paid_charge,
    verify_signature,
)


def test_official_signature_raw_bytes_rotation_and_stale_rejection():
    raw = b'{"id":"evnt_test_fixture"}'
    secret = b'unit-test-webhook-secret-32bytes!!'
    encoded = base64.b64encode(secret).decode()
    stamp = '2000000000'
    signature = hmac.new(secret, stamp.encode() + b'.' + raw, hashlib.sha256).hexdigest()
    assert verify_signature(raw, stamp, '0'*64 + ',' + signature, encoded, now=2000000000)
    assert not verify_signature(raw+b' ', stamp, signature, encoded, now=2000000000)
    assert not verify_signature(raw, stamp, signature, encoded, now=2000000301)
    assert not verify_signature(raw, stamp, signature, 'not base64!', now=2000000000)
    assert not verify_signature(raw, stamp, signature, '', now=2000000000)
    assert not verify_signature(raw*10000, stamp, signature, encoded, now=2000000000)


def paid(**changes):
    return {'object': 'charge', 'id': 'chrg_test_fixture', 'livemode': False, 'paid': True,
            'refunded_amount': 0,
            'status': 'successful', 'amount': 10000, 'currency': 'thb',
            'metadata': {'socialone_reference': 'intent-fixture'}, **changes}


@pytest.mark.parametrize('changes', [{'livemode': True}, {'amount': True}, {'amount': 1},
                                    {'currency': 'USD'}, {'paid': False}, {'status': 'pending'},
                                    {'metadata': None}, {'metadata': {'socialone_reference': 'other'}}, {'id': None},
                                    {'refunded_amount': 1}, {'refunded_amount': None}, {'reversed': True}])
def test_charge_cannot_settle_wrong_amount_currency_identity_or_mode(changes):
    with pytest.raises(PaymentVerificationError):
        verify_paid_charge(paid(**changes), reference='intent-fixture', amount=10000)


def test_sandbox_transport_never_accepts_live_key_or_redirect(tmp_path):
    key = tmp_path / 'test-secret'
    key.write_text('skey_live_fixture')
    with pytest.raises(PaymentVerificationError):
        OmiseSandbox(key)
    key.write_text('skey_test_fixture')
    calls = []
    def transport(request):
        calls.append(request)
        assert str(request.url) == 'https://api.omise.co/charges/chrg_test_fixture'
        return httpx.Response(200, json=paid())
    adapter = OmiseSandbox(key, transport=httpx.MockTransport(transport))
    try:
        with pytest.raises(PaymentVerificationError):
            adapter.retrieve_charge('chrg_live_fixture')
        result = adapter.retrieve_charge('chrg_test_fixture')
        assert verify_paid_charge(result, reference='intent-fixture', amount=10000) == 'chrg_test_fixture'
        assert len(calls) == 1
    finally:
        adapter.close()


def test_sandbox_rejects_non_object_and_wrong_charge_identity(tmp_path):
    with pytest.raises(PaymentVerificationError, match='Invalid charge'):
        verify_paid_charge([], reference='intent-fixture', amount=10000)
    key = tmp_path / 'test-secret'
    key.write_text('skey_test_fixture')
    adapter = OmiseSandbox(key, transport=httpx.MockTransport(
        lambda _: httpx.Response(200, json=paid(id='chrg_test_different'))))
    try:
        with pytest.raises(PaymentVerificationError, match='identity mismatch'):
            adapter.retrieve_charge('chrg_test_fixture')
    finally:
        adapter.close()
    adapter = OmiseSandbox(key, transport=httpx.MockTransport(lambda _: httpx.Response(302, headers={'location': 'https://example.test'})))
    try:
        with pytest.raises(PaymentVerificationError):
            adapter.retrieve_charge('chrg_test_fixture')
    finally:
        adapter.close()


def test_sandbox_rejects_invalid_charge_and_refund_requests_or_receipts(tmp_path):
    key = tmp_path / 'test-secret'
    key.write_text('skey_test_fixture')
    calls = []

    def respond(request):
        calls.append((request.method, request.url.path))
        if request.method == 'GET':
            return httpx.Response(200, json=[])
        return httpx.Response(200, json={'object': 'refund', 'charge': 'chrg_test_different',
                                       'id': 'rfnd_test_fixture', 'amount': 2000, 'currency': 'thb', 'livemode': False})

    adapter = OmiseSandbox(key, transport=httpx.MockTransport(respond))
    try:
        with pytest.raises(PaymentVerificationError):
            adapter.create_charge(reference='fixture', amount=1999, method='promptpay',
                                  return_uri='http://127.0.0.1/', expires_at=datetime.now(UTC))
        with pytest.raises(PaymentVerificationError):
            adapter.refund_charge('chrg_live_fixture', 2000)
        assert calls == []
        with pytest.raises(PaymentVerificationError):
            adapter.retrieve_charge('chrg_test_fixture')
        with pytest.raises(PaymentVerificationError):
            adapter.refund_charge('chrg_test_fixture', 2000)
        assert calls == [('GET', '/charges/chrg_test_fixture'), ('POST', '/charges/chrg_test_fixture/refunds')]
    finally:
        adapter.close()
