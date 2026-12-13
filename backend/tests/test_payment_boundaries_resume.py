"""Offline payment input boundaries. No merchant, credentials or database required."""
import asyncio
import base64
import hmac
from unittest.mock import Mock

import pytest
from fastapi import HTTPException, Request
from pydantic import ValidationError

from app.api.v1 import deposits

STAMP = b'2000000000'
EVENT = (b'{"object":"event","id":"evnt_test_fixture","livemode":false,'
         b'"key":"charge.complete","data":{"object":"charge","id":"chrg_test_fixture","livemode":false}}')


@pytest.fixture
def webhook(monkeypatch):
    secret = b'local-webhook-test-only'
    config = Mock()
    config.signing_file.read_text.return_value = base64.b64encode(secret).decode()
    settle = Mock(return_value={'accepted': True})
    monkeypatch.setattr(deposits, 'require_settings', lambda: config)
    monkeypatch.setattr(deposits, 'time', lambda: int(STAMP))
    monkeypatch.setattr(deposits, 'settle_event', settle)

    def send(body, *, stamp=STAMP):
        async def receive():
            return {'type': 'http.request', 'body': body}

        signature = hmac.digest(secret, stamp + b'.' + body, 'sha256').hex().encode()
        headers = [(b'omise-signature-timestamp', stamp), (b'omise-signature', signature)]
        return asyncio.run(deposits.webhook(Request({'type': 'http', 'headers': headers}, receive)))

    return send, settle


@pytest.mark.parametrize('body', [
    pytest.param(EVENT.replace(b'"object":"event"', b'"livemode":true,"object":"event"'), id='duplicate-mode'),
    pytest.param(EVENT.replace(b'"object":"charge"', b'"id":"chrg_test_other","object":"charge"'),
                 id='conflicting-charge'),
    pytest.param(EVENT.replace(b'"object":"charge"', b'"amount":NaN,"object":"charge"'), id='invalid-number'),
    pytest.param(EVENT.replace(b'"object":"charge"', b'"object":"refund"'), id='wrong-charge-object'),
    pytest.param(EVENT.replace(b'"charge.complete"', b'"refund.create"').replace(b'"id":"chrg', b'"charge":"chrg'),
                 id='wrong-refund-object'),
    pytest.param(EVENT.replace(b'"charge.complete"', b'null'), id='invalid-key'),
    pytest.param(EVENT.replace(b'"chrg_test_fixture"', b'"chrg_live_fixture"'), id='live-charge'),
])
def test_ambiguous_or_invalid_signed_events_never_reach_settlement(webhook, body):
    send, settle = webhook
    with pytest.raises(HTTPException) as error:
        send(body)
    assert error.value.status_code == 400
    settle.assert_not_called()


@pytest.mark.parametrize('key', [b'charge.complete', b'charge.expire', b'refund.create'])
def test_signed_event_routes_by_charge_reference(webhook, key):
    send, settle = webhook
    body = EVENT.replace(b'charge.complete', key)
    if key == b'refund.create':
        body = body.replace(b'"object":"charge","id"', b'"object":"refund","id":"rfnd_test_fixture","charge"')
    assert send(body) == {'accepted': True}
    settle.assert_called_once()
    assert settle.call_args.args[2:4] == ('evnt_test_fixture', 'chrg_test_fixture')


def test_minimal_refund_notification_with_only_a_test_charge_still_routes(webhook):
    send, settle = webhook
    body = EVENT.replace(b'charge.complete', b'refund.create').replace(b'"object":"charge","id"', b'"charge"')
    assert send(body) == {'accepted': True}
    settle.assert_called_once()
    assert settle.call_args.args[3] == 'chrg_test_fixture'


def test_stale_signature_rejected_before_parsing_and_unrelated_event_ignored(webhook):
    send, settle = webhook
    with pytest.raises(HTTPException) as error:
        send(b'bad json', stamp=b'1999999699')
    assert error.value.status_code == 403
    assert send(EVENT.replace(b'charge.complete', b'customer.create')) == {'accepted': True}
    settle.assert_not_called()


def test_reconcile_accepts_only_a_complete_test_reference_or_none():
    assert deposits.ReconcileDeposit().charge_id is None
    assert deposits.ReconcileDeposit(charge_id='chrg_test_fixture').charge_id == 'chrg_test_fixture'
    with pytest.raises(ValidationError):
        deposits.ReconcileDeposit(charge_id='chrg_live_other_chrg_test_fixture')
