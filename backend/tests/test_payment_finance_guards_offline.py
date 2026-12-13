"""Finance deposit authorization and replay guards exercised with in-memory doubles."""

from contextlib import nullcontext
from types import SimpleNamespace
from unittest.mock import Mock
from uuid import UUID

import pytest
from fastapi import HTTPException, Request

from app.api.v1 import deposits
from app.api.v1.market_access import RouteContext

REFERENCE = UUID('36ef27f4-82f2-4cd2-99e8-c6b5acad256f')
MERCHANT = 'acct_test_fixture'
CHARGE = 'chrg_test_fixture'


@pytest.fixture
def finance_request(monkeypatch):
    connection = Mock()
    app = SimpleNamespace(state=SimpleNamespace(engine=SimpleNamespace(begin=lambda: nullcontext(connection))))
    request = Request({'type': 'http', 'method': 'POST', 'headers': [], 'app': app})
    session = Mock(return_value={'role': 'admin', 'permissions': ['finance'], 'id': 1})
    monkeypatch.setattr(RouteContext, 'session', session)
    return request, connection, session


@pytest.mark.parametrize('account', [
    {'role': 'customer', 'permissions': ['finance']},
    {'role': 'admin', 'permissions': ['support']},
])
@pytest.mark.parametrize('action', ['refund', 'reconcile'])
def test_non_finance_roles_cannot_read_deposit_or_call_provider(monkeypatch, finance_request, account, action):
    request, connection, session = finance_request
    session.return_value = account
    read_deposit = Mock()
    provider = Mock()
    monkeypatch.setattr(deposits, 'deposit_row', read_deposit)
    monkeypatch.setattr(deposits, 'provider', provider)

    with pytest.raises(HTTPException) as error:
        if action == 'refund':
            deposits.refund(request, REFERENCE, deposits.RefundDeposit(reason='Offline refund check'))
        else:
            deposits.finance_reconcile(request, REFERENCE, deposits.ReconcileDeposit())

    assert error.value.status_code == 403
    assert session.call_args.kwargs == {'csrf': True}
    read_deposit.assert_not_called()
    provider.assert_not_called()
    assert connection.mock_calls == []


def test_pending_refund_duplicate_returns_existing_result_without_provider_or_wallet_write(monkeypatch, finance_request):
    request, connection, _ = finance_request
    row = {'status': 'paid', 'refund_requested_at': object()}
    expected = {'status': 'paid', 'refund_status': 'pending'}
    provider = Mock()
    wallet_change = Mock()
    monkeypatch.setattr(deposits, 'deposit_row', Mock(return_value=row))
    monkeypatch.setattr(deposits, 'public_deposit', Mock(return_value=expected))
    monkeypatch.setattr(deposits, 'provider', provider)
    monkeypatch.setattr(deposits, 'wallet_change', wallet_change)

    assert deposits.refund(request, REFERENCE, deposits.RefundDeposit(reason='Duplicate refund')) == expected
    provider.assert_not_called()
    wallet_change.assert_not_called()
    assert connection.mock_calls == []


def test_recorded_webhook_replay_is_acknowledged_without_provider_or_ledger_write(monkeypatch, finance_request):
    request, connection, session = finance_request
    connection.scalar.return_value = 1
    provider = Mock()
    synchronize = Mock()
    monkeypatch.setattr(deposits, 'provider', provider)
    monkeypatch.setattr(deposits, 'synchronize', synchronize)

    assert deposits.settle_event(request, SimpleNamespace(merchant=MERCHANT), 'evnt_test_fixture', CHARGE, {}) == {
        'accepted': True,
    }
    assert connection.scalar.call_count == 1
    assert connection.scalar.call_args.args[1] == {'merchant': MERCHANT, 'id': 'evnt_test_fixture'}
    connection.execute.assert_not_called()
    session.assert_not_called()
    provider.assert_not_called()
    synchronize.assert_not_called()
